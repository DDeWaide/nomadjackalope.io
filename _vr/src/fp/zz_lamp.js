/* The giant's lantern (14_lamp.js) belongs to the winter night in the forest: with the sun up it stays away, in the flight and on the moon he needs neither hand for it */
vkFirst.lamp = () => G.mode === 'play' || G.mode === 'launch' ? clamp((G.winter - .3) * 1.6) : 0;
