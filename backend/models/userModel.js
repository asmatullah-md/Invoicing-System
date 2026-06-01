import mongoose from 'mongoose';
const userSchema = new mongoose.Schema({
    name:{
        type:String,
        required:[true, 'User name is required'],
        trim:true
    },
    email:{
        type:String,
        require:[true, 'Email name is required'],
        unique:true,
        trim:true,
        lowercase:true
    },
    password:{
        type:String,
        required:[true, 'Password is required'],
    },
    role:{
        type:String,
        enum:['Admin','Staff','Manager','Accountant'],
        default:'Staff'
    },
    isActive:{
        type:Boolean,
        default:true,
    }
},{timestamps:true})

const User = mongoose.model("User",userSchema);
export default User;