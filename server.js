require('dotenv').config()
const express = require('express')
require('./database/database')
const userRouter = require('./routes/userRouter')
const transactionRouter = require('./routes/transactionRouter')
const cors = require('cors')
// cors is to give permission to your frontend to enable them make an api call
const morgan = require('morgan')

const app = express()
app.use(express.json())
app.use('/bills', require('./routes/billRouter'));

// cors must be used before or after express.json
app.use(cors({
    origin: process.env.cors
}))
app.use(morgan())
// morgan too needs to be closed to the express.json. its a logger,showing the endpoints, when its called nd what method was used in calling
app.use(userRouter)
app.use(transactionRouter)
app.use(userRouter) 

const PORT = process.env.PORT

app.listen(PORT, ()=>{
    console.log(`Server is running on PORT: ${PORT}`);
    
})
