//teleport the tool
const express = require('express');
const Router = express.Router();
//import the important files
const {login,register} = require('../controol/loginandregister');
const { Upload_User,get_user_profile,Open_files} =require('../controol/user.js')
const {sendfeedback} = require('../controol/feedback.js')
const {Deletefile} = require('../controol/user.js')
const {get_user_accountes,blockorunblockuser,Admin_Upload } = require('../controol/admin.js')
const{permissions} = require('../permissions/useroradmin.js')
const { ask_ai } = require('../controol/ai.js'); // عدّل المسار حسب مكان ملف الكنترولر
//route the files in Routers
Router.post('/register',register)
Router.post('/login',login)
Router.post('/Upload_User',Upload_User)
Router.get('/get_user_profile/:id',get_user_profile)
Router.get('/Open_files/:fileName', Open_files);
Router.delete('/Deletefile/:userId/:fileName',Deletefile)
Router.get('/get_user_accountes', permissions,get_user_accountes);
Router.post('/blockorunblockuser/:userId', permissions,blockorunblockuser);
Router.post('/Admin_Upload', Admin_Upload,permissions);
Router.post('/ask_ai', ask_ai);
//export the model
module.exports = Router;