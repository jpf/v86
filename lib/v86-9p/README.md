# v86-9p

A standalone implementation of the 9P2000.L filesystem protocol, extracted from the [v86](https://github.com/copy/v86) x86 virtualization project.

## Overview

This library provides:
- **Virtio9p**: A VirtIO-based 9P device implementation
- **Filesystem**: An in-memory Unix-like filesystem
- **Marshall**: Data serialization utilities for the 9P protocol

## Features

- Full 9P2000.L protocol support
- In-memory filesystem with standard Unix operations
- Support for files, directories, symlinks, and device nodes
- File locking (advisory locks)
- Extended attributes (basic support)
- VirtIO transport layer

## Usage

```javascript
const { Virtio9p, FS, marshall } = require('v86-9p');

// Create a filesystem
const fs = new FS(storage);

// Create a 9P device
const virtio9p = new Virtio9p(fs, cpu, bus);
```

## API

### Virtio9p

The main 9P device implementation that handles protocol messages and interacts with the filesystem.

### FS (Filesystem)

An in-memory filesystem implementation supporting:
- File and directory operations
- Symlinks and hard links
- File locking
- Mounting of nested filesystems
- State serialization/deserialization

### marshall

Utilities for marshalling and unmarshalling data according to the 9P protocol specification.

## Protocol Support

Implements 9P2000.L protocol operations including:
- version, attach, walk, open, create
- read, write, clunk, remove
- getattr, setattr, statfs
- readdir, fsync, lock, getlock
- link, symlink, readlink, rename
- mkdir, mknod

## License

BSD-2-Clause (same as v86)

## Credits

Extracted from [v86](https://github.com/copy/v86) by copy and contributors.
