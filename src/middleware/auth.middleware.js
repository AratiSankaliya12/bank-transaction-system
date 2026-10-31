const userModel = require("../models/user.model");
const jwt = require("jsonwebtoken");
const tokenBlackListModel = require("../models/blacklist.model")


async function authMiddleware(req, res, next){

    const token = req.cookies.token || req.headers.authorization?.split(" ")[1]

    if(!token){
        return res.status(401).json({
            success: false,
            message: "Unauthorized access. Token not found"
        })
    }

    const isBlacklisted = await tokenBlackListModel.findOne({ token });

    if (isBlacklisted) {
        return res.status(401).json({
            message: "Unauthorized access, token is invalid"
        });
    }

    try{
        const decoded = jwt.verify(token, process.env.JWT_SECRET)

        const user = await userModel.findById(decoded.userId)

        req.user = user
        
        return next()

    }catch(err){
        return res.status(401).json({
            success: false,
            message: "Unauthorized access. Invalid token"
        })
    }
}

async function authSystemUserMiddleware(req, res, next){

    const token = req.cookies.token || req.headers.authorization?.split(" ")[1]

    if(!token){
        return res.status(401).json({
            success: false,
            message: "Unauthorized access. Token not found"
        })
    }

    const isBlacklisted = await tokenBlackListModel.findOne({ token });

    if (isBlacklisted) {
        return res.status(401).json({
            message: "Unauthorized access, token is invalid"
        });
    }

    try{
        const decoded = jwt.verify(token, process.env.JWT_SECRET)

        const user = await userModel.findById(decoded.userId).select("+systemUser")

        if(!user.systemUser){
            return res.status(403).json({
                success: false,
                message: "Forbidden access. User is not a system user"
            })
        }

        req.user = user

        return next()

    }catch(err){
        return res.status(401).json({
            success: false,
            message: "Unauthorized access. Invalid token"
        })
    }
}


module.exports = { authMiddleware , authSystemUserMiddleware }