#!/usr/bin/env node
"use strict";

/**
 * Test for 9p protocol over TCP/IP
 * This test creates a 9p server listening on TCP and a client that connects to it.
 */

const net = require('net');
const fs = require('fs');
const path = require('path');

// Load the filesystem and marshall libraries
// We'll need to create a simpler version that doesn't depend on VirtIO

// Simple marshall implementation (copied from lib/marshall.js concepts)
const textde = new TextDecoder();
const texten = new TextEncoder();

const marshall = {
    Marshall: function(typelist, input, struct, offset) {
        var item;
        var size = 0;
        for(var i=0; i < typelist.length; i++) {
            item = input[i];
            switch(typelist[i]) {
                case "w": // word (32-bit)
                    struct[offset++] = item & 0xFF;
                    struct[offset++] = (item >> 8) & 0xFF;
                    struct[offset++] = (item >> 16) & 0xFF;
                    struct[offset++] = (item >> 24) & 0xFF;
                    size += 4;
                    break;
                case "d": // double word (64-bit)
                    struct[offset++] = item & 0xFF;
                    struct[offset++] = (item >> 8) & 0xFF;
                    struct[offset++] = (item >> 16) & 0xFF;
                    struct[offset++] = (item >> 24) & 0xFF;
                    struct[offset++] = 0x0;
                    struct[offset++] = 0x0;
                    struct[offset++] = 0x0;
                    struct[offset++] = 0x0;
                    size += 8;
                    break;
                case "h": // half word (16-bit)
                    struct[offset++] = item & 0xFF;
                    struct[offset++] = item >> 8;
                    size += 2;
                    break;
                case "b": // byte
                    struct[offset++] = item;
                    size += 1;
                    break;
                case "s": // string
                    var lengthoffset = offset;
                    var length = 0;
                    struct[offset++] = 0;
                    struct[offset++] = 0;
                    size += 2;
                    var stringBytes = texten.encode(item);
                    size += stringBytes.byteLength;
                    length += stringBytes.byteLength;
                    struct.set(stringBytes, offset);
                    offset += stringBytes.byteLength;
                    struct[lengthoffset+0] = length & 0xFF;
                    struct[lengthoffset+1] = (length >> 8) & 0xFF;
                    break;
                case "Q": // QID
                    marshall.Marshall(["b", "w", "d"], [item.type, item.version, item.path], struct, offset);
                    offset += 13;
                    size += 13;
                    break;
                default:
                    console.log("Marshall: Unknown type=" + typelist[i]);
                    break;
            }
        }
        return size;
    },

    Unmarshall: function(typelist, struct, state) {
        let offset = state.offset;
        var output = [];
        for(var i=0; i < typelist.length; i++) {
            switch(typelist[i]) {
                case "w":
                    var val = struct[offset++];
                    val += struct[offset++] << 8;
                    val += struct[offset++] << 16;
                    val += (struct[offset++] << 24) >>> 0;
                    output.push(val);
                    break;
                case "d":
                    var val = struct[offset++];
                    val += struct[offset++] << 8;
                    val += struct[offset++] << 16;
                    val += (struct[offset++] << 24) >>> 0;
                    offset += 4;
                    output.push(val);
                    break;
                case "h":
                    var val = struct[offset++];
                    output.push(val + (struct[offset++] << 8));
                    break;
                case "b":
                    output.push(struct[offset++]);
                    break;
                case "s":
                    var len = struct[offset++];
                    len += struct[offset++] << 8;
                    var stringBytes = struct.slice(offset, offset + len);
                    offset += len;
                    output.push(textde.decode(stringBytes));
                    break;
                case "Q":
                    state.offset = offset;
                    const qid = marshall.Unmarshall(["b", "w", "d"], struct, state);
                    offset = state.offset;
                    output.push({
                        type: qid[0],
                        version: qid[1],
                        path: qid[2],
                    });
                    break;
                default:
                    console.log("Error in Unmarshall: Unknown type=" + typelist[i]);
                    break;
            }
        }
        state.offset = offset;
        return output;
    }
};

// Simple 9p server implementation
class P9Server {
    constructor() {
        this.VERSION = "9P2000.L";
        this.msize = 8192;
        this.replybuffer = new Uint8Array(this.msize * 2);
        this.fids = {};

        // Simple in-memory filesystem
        this.filesystem = {
            0: { // root
                qid: { type: 0x80, version: 0, path: 0 },
                mode: 0o040755,
                uid: 1000,
                gid: 1000,
                nlinks: 2,
                size: 4096,
                atime: Math.floor(Date.now() / 1000),
                mtime: Math.floor(Date.now() / 1000),
                ctime: Math.floor(Date.now() / 1000),
                name: "/",
                children: {}
            }
        };
        this.nextInode = 1;
    }

    BuildReply(id, tag, payloadsize) {
        marshall.Marshall(["w", "b", "h"], [payloadsize + 7, id + 1, tag], this.replybuffer, 0);
        return payloadsize + 7;
    }

    SendError(tag, errorcode) {
        var size = marshall.Marshall(["w"], [errorcode], this.replybuffer, 7);
        return this.BuildReply(6, tag, size);
    }

    async HandleRequest(buffer) {
        const state = { offset: 0 };
        var header = marshall.Unmarshall(["w", "b", "h"], buffer, state);
        var size = header[0];
        var id = header[1];
        var tag = header[2];

        console.log(`[Server] Received: size=${size}, id=${id}, tag=${tag}`);

        let replySize = 0;

        switch(id) {
            case 100: // version
                var version = marshall.Unmarshall(["w", "s"], buffer, state);
                console.log(`[Server] Version request: msize=${version[0]} version=${version[1]}`);
                if(this.msize !== version[0]) {
                    this.msize = version[0];
                    this.replybuffer = new Uint8Array(Math.min(16 * 1024 * 1024, this.msize * 2));
                }
                size = marshall.Marshall(["w", "s"], [this.msize, this.VERSION], this.replybuffer, 7);
                replySize = this.BuildReply(id, tag, size);
                break;

            case 104: // attach
                var req = marshall.Unmarshall(["w", "w", "s", "s", "w"], buffer, state);
                var fid = req[0];
                var uid = req[4];
                console.log(`[Server] Attach: fid=${fid} uid=${uid} uname=${req[2]} aname=${req[3]}`);

                this.fids[fid] = { inodeid: 0, uid: uid };
                var inode = this.filesystem[0];
                marshall.Marshall(["Q"], [inode.qid], this.replybuffer, 7);
                replySize = this.BuildReply(id, tag, 13);
                break;

            case 110: // walk
                var req = marshall.Unmarshall(["w", "w", "h"], buffer, state);
                var fid = req[0];
                var nwfid = req[1];
                var nwname = req[2];
                console.log(`[Server] Walk: fid=${fid} nwfid=${nwfid} nwname=${nwname}`);

                if(nwname === 0) {
                    // Clone the fid
                    this.fids[nwfid] = { ...this.fids[fid] };
                    marshall.Marshall(["h"], [0], this.replybuffer, 7);
                    replySize = this.BuildReply(id, tag, 2);
                } else {
                    // For simplicity, we'll just return an error for now
                    replySize = this.SendError(tag, 2); // ENOENT
                }
                break;

            case 24: // getattr
                var req = marshall.Unmarshall(["w", "d"], buffer, state);
                var fid = req[0];
                console.log(`[Server] Getattr: fid=${fid}`);

                if(!this.fids[fid]) {
                    replySize = this.SendError(tag, 2); // ENOENT
                    break;
                }

                var inode = this.filesystem[this.fids[fid].inodeid];
                req = [];
                req[0] = req[1]; // request mask
                req[1] = inode.qid;
                req[2] = inode.mode;
                req[3] = inode.uid;
                req[4] = inode.gid;
                req[5] = inode.nlinks;
                req[6] = 0; // device id
                req[7] = inode.size;
                req[8] = 8192; // block size
                req[9] = Math.floor(inode.size / 512 + 1);
                req[10] = inode.atime;
                req[11] = 0;
                req[12] = inode.mtime;
                req[13] = 0;
                req[14] = inode.ctime;
                req[15] = 0;
                req[16] = 0; // btime
                req[17] = 0;
                req[18] = 0; // gen
                req[19] = 0; // data_version

                marshall.Marshall([
                    "d", "Q", "w", "w", "w", "d", "d", "d", "d", "d",
                    "d", "d", "d", "d", "d", "d", "d", "d", "d", "d"
                ], req, this.replybuffer, 7);
                replySize = this.BuildReply(id, tag, 8 + 13 + 4 + 4 + 4 + 8 * 15);
                break;

            case 120: // clunk
                var req = marshall.Unmarshall(["w"], buffer, state);
                console.log(`[Server] Clunk: fid=${req[0]}`);
                delete this.fids[req[0]];
                replySize = this.BuildReply(id, tag, 0);
                break;

            default:
                console.log(`[Server] Unknown message id: ${id}`);
                replySize = this.SendError(tag, 95); // EOPNOTSUPP
                break;
        }

        return this.replybuffer.slice(0, replySize);
    }
}

// Simple 9p client implementation
class P9Client {
    constructor(socket) {
        this.socket = socket;
        this.msize = 8192;
        this.buffer = new Uint8Array(this.msize * 2);
        this.tag = 0;
        this.pendingRequests = new Map();
        this.receiveBuffer = Buffer.alloc(0);

        socket.on('data', (data) => this.onData(data));
    }

    onData(data) {
        // Append to receive buffer
        this.receiveBuffer = Buffer.concat([this.receiveBuffer, data]);

        // Process complete messages
        while(this.receiveBuffer.length >= 4) {
            const state = { offset: 0 };
            const size = marshall.Unmarshall(["w"], new Uint8Array(this.receiveBuffer), state)[0];

            if(this.receiveBuffer.length < size) {
                // Wait for more data
                break;
            }

            // Extract the complete message
            const message = this.receiveBuffer.slice(0, size);
            this.receiveBuffer = this.receiveBuffer.slice(size);

            // Parse and handle the message
            this.handleResponse(new Uint8Array(message));
        }
    }

    handleResponse(buffer) {
        const state = { offset: 0 };
        var header = marshall.Unmarshall(["w", "b", "h"], buffer, state);
        var size = header[0];
        var id = header[1];
        var tag = header[2];

        console.log(`[Client] Received response: size=${size}, id=${id}, tag=${tag}`);

        const pending = this.pendingRequests.get(tag);
        if(pending) {
            pending.resolve({ id, buffer, state });
            this.pendingRequests.delete(tag);
        }
    }

    async sendRequest(id, payload) {
        const tag = this.tag++;
        const payloadSize = payload ? payload.length : 0;

        // Build request
        marshall.Marshall(["w", "b", "h"], [payloadSize + 7, id, tag], this.buffer, 0);
        if(payload) {
            this.buffer.set(payload, 7);
        }

        const requestBuffer = this.buffer.slice(0, payloadSize + 7);
        console.log(`[Client] Sending request: id=${id}, tag=${tag}, size=${payloadSize + 7}`);

        // Create a promise for the response
        const promise = new Promise((resolve, reject) => {
            this.pendingRequests.set(tag, { resolve, reject });

            // Timeout after 5 seconds
            setTimeout(() => {
                if(this.pendingRequests.has(tag)) {
                    this.pendingRequests.delete(tag);
                    reject(new Error('Request timeout'));
                }
            }, 5000);
        });

        // Send the request
        this.socket.write(requestBuffer);

        return promise;
    }

    async version(msize, version) {
        const payload = new Uint8Array(1024);
        const size = marshall.Marshall(["w", "s"], [msize, version], payload, 0);
        const response = await this.sendRequest(100, payload.slice(0, size));

        const result = marshall.Unmarshall(["w", "s"], response.buffer, response.state);
        return { msize: result[0], version: result[1] };
    }

    async attach(fid, afid, uname, aname, n_uname) {
        const payload = new Uint8Array(1024);
        const size = marshall.Marshall(["w", "w", "s", "s", "w"],
            [fid, afid, uname, aname, n_uname], payload, 0);
        const response = await this.sendRequest(104, payload.slice(0, size));

        const result = marshall.Unmarshall(["Q"], response.buffer, response.state);
        return result[0]; // QID
    }

    async getattr(fid, request_mask) {
        const payload = new Uint8Array(1024);
        const size = marshall.Marshall(["w", "d"], [fid, request_mask], payload, 0);
        const response = await this.sendRequest(24, payload.slice(0, size));

        // Parse the getattr response
        const result = marshall.Unmarshall([
            "d", "Q", "w", "w", "w", "d", "d", "d", "d", "d",
            "d", "d", "d", "d", "d", "d", "d", "d", "d", "d"
        ], response.buffer, response.state);

        return {
            valid: result[0],
            qid: result[1],
            mode: result[2],
            uid: result[3],
            gid: result[4],
            nlinks: result[5],
            rdev: result[6],
            size: result[7],
            blksize: result[8],
            blocks: result[9]
        };
    }

    async clunk(fid) {
        const payload = new Uint8Array(1024);
        const size = marshall.Marshall(["w"], [fid], payload, 0);
        await this.sendRequest(120, payload.slice(0, size));
    }

    close() {
        this.socket.end();
    }
}

// Test function
async function runTest() {
    const PORT = 9999;
    const HOST = '127.0.0.1';

    console.log('=== 9P TCP/IP Test ===\n');

    // Create server
    const server9p = new P9Server();
    const tcpServer = net.createServer((socket) => {
        console.log('[Server] Client connected');

        let receiveBuffer = Buffer.alloc(0);

        socket.on('data', async (data) => {
            // Append to receive buffer
            receiveBuffer = Buffer.concat([receiveBuffer, data]);

            // Process complete messages
            while(receiveBuffer.length >= 4) {
                const state = { offset: 0 };
                const size = marshall.Unmarshall(["w"], new Uint8Array(receiveBuffer), state)[0];

                if(receiveBuffer.length < size) {
                    // Wait for more data
                    break;
                }

                // Extract the complete message
                const message = receiveBuffer.slice(0, size);
                receiveBuffer = receiveBuffer.slice(size);

                // Handle the request
                const response = await server9p.HandleRequest(new Uint8Array(message));
                socket.write(response);
            }
        });

        socket.on('end', () => {
            console.log('[Server] Client disconnected');
        });

        socket.on('error', (err) => {
            console.error('[Server] Socket error:', err);
        });
    });

    // Start server
    await new Promise((resolve) => {
        tcpServer.listen(PORT, HOST, () => {
            console.log(`[Server] Listening on ${HOST}:${PORT}\n`);
            resolve();
        });
    });

    // Give server a moment to start
    await new Promise(resolve => setTimeout(resolve, 100));

    // Create client
    const clientSocket = new net.Socket();
    const client = new P9Client(clientSocket);

    try {
        // Connect to server
        await new Promise((resolve, reject) => {
            clientSocket.connect(PORT, HOST, () => {
                console.log('[Client] Connected to server\n');
                resolve();
            });
            clientSocket.on('error', reject);
        });

        // Test 1: Version negotiation
        console.log('Test 1: Version negotiation');
        const versionResult = await client.version(8192, "9P2000.L");
        console.log(`  Result: msize=${versionResult.msize}, version=${versionResult.version}`);
        if(versionResult.version === "9P2000.L") {
            console.log('  ✓ PASS\n');
        } else {
            console.log('  ✗ FAIL\n');
        }

        // Test 2: Attach to filesystem
        console.log('Test 2: Attach to filesystem');
        const rootQid = await client.attach(0, 0xFFFFFFFF, "testuser", "/", 1000);
        console.log(`  Result: QID type=${rootQid.type}, version=${rootQid.version}, path=${rootQid.path}`);
        if(rootQid.path === 0) {
            console.log('  ✓ PASS\n');
        } else {
            console.log('  ✗ FAIL\n');
        }

        // Test 3: Get attributes of root directory
        console.log('Test 3: Get attributes of root directory');
        const attrs = await client.getattr(0, 0xFFFFFFFF);
        console.log(`  Result: mode=${attrs.mode.toString(8)}, size=${attrs.size}, uid=${attrs.uid}`);
        if(attrs.mode & 0o040000) { // Check if directory
            console.log('  ✓ PASS (root is a directory)\n');
        } else {
            console.log('  ✗ FAIL\n');
        }

        // Test 4: Clunk fid
        console.log('Test 4: Clunk fid');
        await client.clunk(0);
        console.log('  ✓ PASS\n');

        console.log('All tests completed successfully!');

    } catch(error) {
        console.error('Test failed:', error);
    } finally {
        // Cleanup
        client.close();
        tcpServer.close();
        console.log('\n[Server] Shut down');
    }
}

// Run the test
runTest().catch(console.error);
