const {createClient} = require('redis')
require('dotenv').config()


const redisClient = createClient({
    url:process.env.REDIS_URL
});

redisClient.on('error', (err)=>{
    console.log('Redis error: ', err);
    
})

redisClient
.connect()
.then(()=>{
    console.log('Redis connected successfully');
})
.catch((err)=>{
    console.log('Redis connection failed: ', err);
    
});
module.exports = redisClient;