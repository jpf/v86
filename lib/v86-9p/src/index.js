// -------------------------------------------------
// ------------ v86-9p Library Main Export --------
// -------------------------------------------------
// Main export file for the v86-9p library

"use strict";

// Import all modules
const marshall = require('./marshall.js');
const filesystem = require('./filesystem.js');
const virtio9p = require('./virtio9p.js');
const utils = require('./utils.js');

// Re-export everything
module.exports = {
    // Main classes
    Virtio9p: virtio9p.Virtio9p,
    FS: filesystem.FS,
    Inode: filesystem.Inode,
    FSMountInfo: filesystem.FSMountInfo,
    FSLockRegion: filesystem.FSLockRegion,

    // Marshall utilities
    marshall: marshall,

    // Utils
    message: utils.message,
    hex8: utils.hex8,

    // Filesystem constants
    S_IRWXUGO: filesystem.S_IRWXUGO,
    S_IFMT: filesystem.S_IFMT,
    S_IFSOCK: filesystem.S_IFSOCK,
    S_IFLNK: filesystem.S_IFLNK,
    S_IFREG: filesystem.S_IFREG,
    S_IFBLK: filesystem.S_IFBLK,
    S_IFDIR: filesystem.S_IFDIR,
    S_IFCHR: filesystem.S_IFCHR,
    O_RDONLY: filesystem.O_RDONLY,
    O_WRONLY: filesystem.O_WRONLY,
    O_RDWR: filesystem.O_RDWR,
    O_ACCMODE: filesystem.O_ACCMODE,
    STATUS_INVALID: filesystem.STATUS_INVALID,
    STATUS_OK: filesystem.STATUS_OK,
    STATUS_ON_STORAGE: filesystem.STATUS_ON_STORAGE,
    STATUS_UNLINKED: filesystem.STATUS_UNLINKED,
    STATUS_FORWARDING: filesystem.STATUS_FORWARDING,
    JSONFS_VERSION: filesystem.JSONFS_VERSION,
    JSONFS_IDX_NAME: filesystem.JSONFS_IDX_NAME,
    JSONFS_IDX_SIZE: filesystem.JSONFS_IDX_SIZE,
    JSONFS_IDX_MTIME: filesystem.JSONFS_IDX_MTIME,
    JSONFS_IDX_MODE: filesystem.JSONFS_IDX_MODE,
    JSONFS_IDX_UID: filesystem.JSONFS_IDX_UID,
    JSONFS_IDX_GID: filesystem.JSONFS_IDX_GID,
    JSONFS_IDX_TARGET: filesystem.JSONFS_IDX_TARGET,
    JSONFS_IDX_SHA256: filesystem.JSONFS_IDX_SHA256,

    // 9P constants
    VIRTIO_9P_F_MOUNT_TAG: virtio9p.VIRTIO_9P_F_MOUNT_TAG,
    VIRTIO_9P_MAX_TAGLEN: virtio9p.VIRTIO_9P_MAX_TAGLEN,
    MAX_REPLYBUFFER_SIZE: virtio9p.MAX_REPLYBUFFER_SIZE,
    EPERM: virtio9p.EPERM,
    ENOENT: virtio9p.ENOENT,
    EEXIST: virtio9p.EEXIST,
    EINVAL: virtio9p.EINVAL,
    EOPNOTSUPP: virtio9p.EOPNOTSUPP,
    ENOTEMPTY: virtio9p.ENOTEMPTY,
    EPROTO: virtio9p.EPROTO,
    P9_SETATTR_MODE: virtio9p.P9_SETATTR_MODE,
    P9_SETATTR_UID: virtio9p.P9_SETATTR_UID,
    P9_SETATTR_GID: virtio9p.P9_SETATTR_GID,
    P9_SETATTR_SIZE: virtio9p.P9_SETATTR_SIZE,
    P9_SETATTR_ATIME: virtio9p.P9_SETATTR_ATIME,
    P9_SETATTR_MTIME: virtio9p.P9_SETATTR_MTIME,
    P9_SETATTR_CTIME: virtio9p.P9_SETATTR_CTIME,
    P9_SETATTR_ATIME_SET: virtio9p.P9_SETATTR_ATIME_SET,
    P9_SETATTR_MTIME_SET: virtio9p.P9_SETATTR_MTIME_SET,
    P9_STAT_MODE_DIR: virtio9p.P9_STAT_MODE_DIR,
    P9_STAT_MODE_APPEND: virtio9p.P9_STAT_MODE_APPEND,
    P9_STAT_MODE_EXCL: virtio9p.P9_STAT_MODE_EXCL,
    P9_STAT_MODE_MOUNT: virtio9p.P9_STAT_MODE_MOUNT,
    P9_STAT_MODE_AUTH: virtio9p.P9_STAT_MODE_AUTH,
    P9_STAT_MODE_TMP: virtio9p.P9_STAT_MODE_TMP,
    P9_STAT_MODE_SYMLINK: virtio9p.P9_STAT_MODE_SYMLINK,
    P9_STAT_MODE_LINK: virtio9p.P9_STAT_MODE_LINK,
    P9_STAT_MODE_DEVICE: virtio9p.P9_STAT_MODE_DEVICE,
    P9_STAT_MODE_NAMED_PIPE: virtio9p.P9_STAT_MODE_NAMED_PIPE,
    P9_STAT_MODE_SOCKET: virtio9p.P9_STAT_MODE_SOCKET,
    P9_STAT_MODE_SETUID: virtio9p.P9_STAT_MODE_SETUID,
    P9_STAT_MODE_SETGID: virtio9p.P9_STAT_MODE_SETGID,
    P9_STAT_MODE_SETVTX: virtio9p.P9_STAT_MODE_SETVTX,
    P9_LOCK_TYPE_RDLCK: virtio9p.P9_LOCK_TYPE_RDLCK,
    P9_LOCK_TYPE_WRLCK: virtio9p.P9_LOCK_TYPE_WRLCK,
    P9_LOCK_TYPE_UNLCK: virtio9p.P9_LOCK_TYPE_UNLCK,
    P9_LOCK_TYPES: virtio9p.P9_LOCK_TYPES,
    P9_LOCK_FLAGS_BLOCK: virtio9p.P9_LOCK_FLAGS_BLOCK,
    P9_LOCK_FLAGS_RECLAIM: virtio9p.P9_LOCK_FLAGS_RECLAIM,
    P9_LOCK_SUCCESS: virtio9p.P9_LOCK_SUCCESS,
    P9_LOCK_BLOCKED: virtio9p.P9_LOCK_BLOCKED,
    P9_LOCK_ERROR: virtio9p.P9_LOCK_ERROR,
    P9_LOCK_GRACE: virtio9p.P9_LOCK_GRACE,
    FID_NONE: virtio9p.FID_NONE,
    FID_INODE: virtio9p.FID_INODE,
    FID_XATTR: virtio9p.FID_XATTR
};
