class AppError extends Error{
    constructor(statusCode,message){
        super(message);//save the message
        this.statusCode = statusCode;//select the statuscode
        this.status = `${statusCode}`.startsWith('4')?'fail':'error'//if ststuscode startwith 400 or 500 is error
        this.isOperational = true;//select the type of error
        Error.captureStackTrace(this,this.constructor)//download the error
    }//craete the main constructor and select the staus
}//craete the class
module.exports = AppError;