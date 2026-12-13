cloudinary = require('cloudinary')

cloudinary.config({ 
        cloud_name: process.env.C_CloudName, 
        api_key: process.env.C_ApiKey, 
        api_secret: process.env.C_ApiSecret // Click 'View API Keys' above to copy your API secret
    });
    

    module.exports = cloudinary