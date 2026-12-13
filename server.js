require('dotenv').config()
const express = require('express')
require('./database/database')

const app = express()
app.use(express.json())

const PORT = process.env.PORT

app.listen(PORT, ()=>{
    console.log(`Server is running on PORT: ${PORT}`);
    
})