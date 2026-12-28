//the file is contains two functions 
//1- function is resbonsibility to update files on the useraccount
//2- function is catch usename and show in front end 
//=====================================
//teleport the main tools
const fs = require('fs')
const path = require('path')
const USER = require('../data/modules/user.js') 
const MULTer = require('multer')
const {AppError} = require('../errorrhanding/export.js')
//===================================================
//firstly function resbon to put the files on users account
const storage = MULTer.diskStorage({
    destination: (req,file,cb) =>{
        cb(null,'uploads/')
    },//locate the main storage
    filename:(req,file,cb) =>{
        const unsuffix= Date.now()+ "_" +Math.round(Math.random()*1E9) //create the special name file on server
        cb(null,unsuffix+ "_" + file.originalname)//select and integartion date wit random number 
    }
})
//filter the extinsions
const file_fylter = (req,file,cb) =>{
    if(file.mimetype === 'application/pdf'){
        cb(null,true)
    }
    else{
        cb(new AppError('400','the file is not exites'))
    }
}
//integration
const Upload = MULTer({
    storage:storage,
    fileFilter:file_fylter
})
//function is resbon with put
exports.Upload_User = [
    //defintation the route with frontend
    Upload.single('file'),
   //function wit put the files
 async(req,res,next) =>{
   try{
    if(!req.file){
        return next(new AppError('400','the file is not found'))
    }//if file not found
    const UserId = req.body.UserId //take the id with user
    const UpdateUser = await USER.findByIdAndUpdate(
        UserId,
        {
            $push:{
              pdfs:{
                fileName:req.file.originalname,
                filePath:req.file.path,
                Uploaddata:new Date
              }
            }//push in mongoose
        },{new:true}
    )//put the file and connect to mongoose
    if(!UpdateUser){
        return next(new AppError('400','no file uploaded please try again'))
    }//if the file not ubloaded
    res.status(200).json({
        message:'succees',
        fileinfo:req.file,
        status:'succees'

    })
   } //sucees
   catch(err){
    next(err)
    console.log(err)
   }//fail
 }
]

//=====================================================
//2- function resbon take theusename witho account user and send to frontend
exports.get_user_profile = async(req,res,next) =>{
  try{
    const User_Id = req.params.id //take the id wit user
  const User = await USER.findById(User_Id).select("-password") //search the user with id but without password
  if(!User){
     return next (new AppError('400','the user is not found'))
  }//if user not found
  //send the data to frontend
res.status(200).json({
    status: 'success',
    data: {
        username: User.User_name, // استخدام متغير المستند User
        email: User.email,         // استخدام متغير المستند User
        pdfs: User.pdfs          // استخدام متغير المستند User
    }
})
  }//succees
  catch(err){
    next(err)
    console.log(err)
  }
}//take the data of user
//===================================================================
//3-to open file user
exports.Open_files = async (req, res, next) => {
    try {
        const { fileName } = req.params;//take the filename with params


        if (!fileName) {//if file not found
            return next(new AppError(400, 'اسم الملف مطلوب'));//show the error 
        }

        const safeFileName = path.basename(String(fileName));//clean filename wit any thing
        const baseUploadsDir = path.resolve(__dirname, '..', 'uploads');//select the absloute path on the file 
        const targetFilePath = path.resolve(baseUploadsDir, safeFileName);//security verification
        //sure the absloute path
        if (!targetFilePath.startsWith(baseUploadsDir + path.sep)) {
            return next(new AppError(403, 'غير مسموح بالوصول إلى هذا المسار'));//show the error
        }
        
        // prevent exit the absloute path
        if (!fs.existsSync(targetFilePath)) {
            return next(new AppError(404, 'الملف غير موجود'));
        }

        const stats = await fs.promises.stat(targetFilePath);//take the descriptive information on file
        if (!stats.isFile()) {
            return next(new AppError(400, 'العنصر المطلوب ليس ملفاً'));//show the error
        }//if not isfile not ready

        res.type('application/pdf');//select the type of response to for the google 
        return res.sendFile(targetFilePath);//end of the function
    } catch (err) {
        next(err);
    }
};
//Delete the file with on cloud 
exports.Deletefile= async(req,res,next) =>{
    try{
        const { userId, fileName } = req.params;//take the userID fileName

        if (!userId || !fileName) {//if userID or fileName not found
            return next(new AppError(400, 'معرف المستخدم واسم الملف مطلوبان'));//show the error
        }

        const safeFileName = path.basename(String(fileName));//clean filename wit any thing
        const baseUploadsDir = path.resolve(__dirname, '..', 'uploads');//select the absloute path on the file 
        const targetFilePath = path.resolve(baseUploadsDir, safeFileName);//security verification

        // prevent exit the absloute path        
        if (!targetFilePath.startsWith(baseUploadsDir + path.sep)) {
            return next(new AppError(403, 'غير مسموح بالوصول إلى هذا المسار'));
        }

        // research the user and delete user*sfile onthe array 
        const updatedUser = await USER.findByIdAndUpdate(
            userId,
            {
                $pull: {
                    pdfs: {
                        $or: [
                            { filePath: new RegExp(`${safeFileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) },
                            { fileName: safeFileName }
                        ]
                    }
                }
            },
            { new: true }
        );

        if (!updatedUser) { //if file not user
            return next(new AppError(404, 'المستخدم غير موجود'));//show the errpr
        }

        // delete the main file on her disktop
        if (fs.existsSync(targetFilePath)) {
            await fs.promises.unlink(targetFilePath);
        }

        return res.status(200).json({ //response the answer
            status: 'success',
            message: 'تم حذف الملف بنجاح',
            pdfs: updatedUser.pdfs})
    }//succees
    catch(err){
        next(err) //show the error
    }//fail
}