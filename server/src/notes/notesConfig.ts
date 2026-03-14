// Notes feature configuration
export const notesConfig = {
    // WebSocket port for Hocuspocus (can be same as HTTP server if using upgrade)
    wsPort: parseInt(process.env.HOCUSPOCUS_PORT || '3001', 10),

    // JWT secret for authenticating WebSocket connections
    jwtSecret: process.env.ACCESS_JWT_SECRET || 'your-jwt-secret',

    // Hocuspocus debounce settings for document saves
    hocuspocus: {
        debounce: 2000, // Wait 2 seconds after last change before saving
        maxDebounce: 10000, // Force save after 10 seconds max
        prefix: 'prepx-notes:', // Redis key prefix
    },

    // Redis configuration (optional - for scaling)
    redis: {
        enabled: process.env.REDIS_ENABLED === 'true',
        url: process.env.REDIS_URL || 'redis://localhost:6379',
    },
};

export default notesConfig;
