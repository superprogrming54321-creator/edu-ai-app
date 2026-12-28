//teleport the tool
const express = require('express');
const AppError = require('./errorrhanding/export')
const mongoose = require('mongoose')
const cors = require('cors')
const dotenv = require('dotenv').config()
const authRouter = require('./router/router')
const path = require('path')
//create the app and router
const app = express();
app.use(express.static(path.join(__dirname, '../frontend')))
app.get('/',(req,res) =>{
   res.redirect('/login/index.html')
})
const url = process.env.URL;
//solve problem the diffrent PORTs
app.use(cors())
app.use(express.json())
//connect daatbase
const connect_database = async() =>{
try{
mongoose.set('strictQuery',false) //read the _ mongoose
await mongoose.connect(url)
console.log('succees to connect network')
}//succes
catch(err){
console.log(err)// show the error
}//error
}
connect_database()
//connect the roters
app.use('/api/users',authRouter)
//uses the global Error handing
app.use(AppError.middleware)
//app run
const PORT = process.env.PORT || 3000; //select the port
app.listen(PORT , () =>{
console.log('the sever is succees')
})