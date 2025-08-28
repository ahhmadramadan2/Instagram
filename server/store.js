const me = { id: "u_me", username: "you", name: "You" };


const posts = [];
const stories = [];


const newId = () => Math.random().toString(36).slice(2) + "-" + Date.now().toString(36);


const serializePost = (p, viewerId = me.id) => ({
id: p.id,
authorId: p.authorId,
imageUrls: p.imageUrls,
caption: p.caption,
createdAt: p.createdAt,
likesCount: p.likes.size,
liked: p.likes.has(viewerId),
});


module.exports = { me, posts, stories, newId, serializePost };