// -------------------------------------------------
// -------------------- Utils ----------------------
// -------------------------------------------------
// Utility functions for 9p library

"use strict";

/**
 * Converts a number to hexadecimal string
 * @param {number} n
 * @return {string}
 */
function hex8(n)
{
    if(typeof h !== 'undefined')
    {
        return h(n);
    }
    return "0x" + n.toString(16);
}

/**
 * Message utilities for logging and debugging
 */
var message = {};

/**
 * Debug logging function
 * @param {...string} log
 */
message.Debug = function(log)
{
    if(typeof dbg_log !== 'undefined' && typeof LOG_9P !== 'undefined')
    {
        dbg_log([].slice.apply(arguments).join(" "), LOG_9P);
    }
    else if(typeof console !== 'undefined')
    {
        console.log.apply(console, arguments);
    }
};

/**
 * Abort function for critical errors
 */
message.Abort = function()
{
    if(typeof DEBUG !== 'undefined' && DEBUG)
    {
        throw new Error("message.Abort()");
    }
};

// Export for use in other modules
if(typeof module !== 'undefined' && module.exports)
{
    module.exports = { hex8, message };
}
