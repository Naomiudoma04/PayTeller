require('dotenv').config()
const express = require('express')
require('./database/database')
const userRouter = require('./routes/userRouter')

const app = express()
app.use(express.json())
app.use(userRouter)

const PORT = process.env.PORT

app.listen(PORT, ()=>{
    console.log(`Server is running on PORT: ${PORT}`);
    
})