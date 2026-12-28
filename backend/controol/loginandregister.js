//create the accountes 
//1- teleport the tool
//2- create the register 
//3- craete the login
//4- export the functions
//=============================

//1- teleport the tool
const USERS = require('../data/modules/user')
const jwt = require('jsonwebtoken')
const bcrypt = require('bcrypt')
const {AppError} = require('../errorrhanding/export')
//craete the register
exports.register = async(req,res,next) =>{//create the async function 
    try{
        const phone = await USERS.findOne({phone:req.body.phone}) //save the phone user in variable
        if(phone){
            return next (new AppError(401,'This phone number is already registered; please use another number.'));
        }//if phone not existing
        const password_bcrypt = await bcrypt.genSalt(10); //select the level bcrypt
        const password = await bcrypt.hash(req.body.password,password_bcrypt) //bcrypt the password
        let new_user = new USERS({
            User_name:req.body.User_name,
            phone:req.body.phone,
            email:req.body.email,
            age:req.body.age,
            personality:req.body.personality,
            password:password,
        })//create the new user
        await new_user.save()//save the new user
        const token = jwt.sign(
            {id:new_user._id},//select the id in user
            process.env.JWT,
            {expiresIn:"30d"}
        )//save the token in user
        res.status(200).json({status:201,token,message:'succees the crate account'}) //succees in create account
    }//succees
    catch(err){ //fail
        next(err) //process the fails
        console.log("🔥 تفاصيل الخطأ الحقيقي:", err);
    }
}

//create the login
exports.login = async(req,res,next) =>{//ctreate the function
  try{
    let user = await USERS.findOne({phone:req.body.phone}) //sure the phone in database
    if(!user){
       return next (new AppError(404,'not found the user please sure you have account on the web'))
    }//if dont find user in database
    const password = await bcrypt.compare(req.body.password , user.password) //Comparison between a user's password and the password stored in the database
    if(!password){
        return next(new AppError(401,'Please enter a valid password.'))
    }// compare user*spassword and password in database
    const token = jwt.sign(
            {id:user._id},//select the id in user
            process.env.JWT,
            {expiresIn:"30d"}
    )//save the token in user
    res.status(200).json({
    status: 'success',
    token: token,
    userId: user._id, // <--- تأكد من إرسال هذا الحطر أو user كاملاً
    user: user        // <--- أو إرسال كائن المستخدم هكذا
});
  }   
  catch(err){
    next(err) //procees the fail
  }//fail
}
