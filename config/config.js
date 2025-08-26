const env = process.env.NODE_ENV || 'production'

/**
 * insert your API Key & Secret for each environment 
 * keep this file local and never push it to a public repo for security purposes.
 */
const config = {
    development :{
        APIKey : '7_Smw4YfS_K0jCl2AuWOnw',
        APISecret : 'j0RsuMKL9OZns09Clqr6lrzLJxSKXt0GX3lK'
    },
    production:{    
        APIKey : '7_Smw4YfS_K0jCl2AuWOnw',
        APISecret : 'j0RsuMKL9OZns09Clqr6lrzLJxSKXt0GX3lK'
    }
};

module.exports = config[env]