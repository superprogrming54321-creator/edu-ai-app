//middleware
const error_fetching =(err,req,res,next) =>{ //create the function
    //select the type error
     err.statusCode = err.statusCode || 500;
     err.status = err.status || 'error';
   if(err.code === 11000){
    err.message = 'error in database'
   }//handle withe errorrs database
   if(err.statusCode === 404){
    err.message = err.message ||'not found'
   }//handle with errors
   //=======================
   //select the environment
   if(process.env.NODE_ENV === 'production'){
    return res.status(err.statusCode).json({
       status:err.status,
       message:err.message
    })//select the type of response Depending on the environment
   }
   else{
    return res.status(err.statusCode).json({
       status:err.status,
       message:err.message,
       stack:err.stack,
       error:err
    })//select the type of response Depending on the environment on the production
   }
}
module.exports = error_fetching;