/* The giant's lantern (14_lamp.js) burns all night and fades as the morning comes */
vkFirst.lamp = () => G.room ? .8 : clamp(1 - Post.fin.uniforms.uDawn.value * 1.4);
