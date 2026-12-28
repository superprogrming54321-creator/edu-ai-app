//==========create the schema ===================
//1- users
//==========================
const mongoose = require('mongoose');//teleport the tool
const Schema = mongoose.Schema;//create the schema
const pdfSchema = new Schema({
    fileName: { type: String, required: true },
    filePath: { type: String, required: true },
    Uploaddata: { type: Date, default: Date.now } // تاريخ الرفع
});
const USER_Schema = new Schema({
   User_name : {type:String,required:true,unique:true,trim:true}, //select username on the name
   phone:{type:String,required:true,unique:true},//select the phone on user
   password:{type:String,required:true},//select the password on user
   email:{type:String,required:true,unique:true,trim:true,lowercase:true},//select the email on user
   age:{type:Number,required:true,min:12},//select the age on user
   personality:{type:String},
   status:{
    type:String,
    enum:['block','unblock'],
    default:'unblock'
   },   
   pdfs: [pdfSchema]
   ,
   role:{type:String,
    enum:['admin','user'],
    default:'user'
   }
},{timestamps:true})//select the propestions of users accounts
//export the model 
module.exports = mongoose.model('user',USER_Schema)

