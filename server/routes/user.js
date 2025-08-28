const expressUser = require("express");
const { me: currentUser } = require("../store");


const userRouter = expressUser.Router();


// GET /api/me
userRouter.get("/me", (_req, res) => {
res.json(currentUser);
});


module.exports = userRouter;