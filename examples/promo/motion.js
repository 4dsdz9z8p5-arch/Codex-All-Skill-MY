const timeline = gsap.timeline({ paused: true });
const entrances = ["y", "x", "y", "x", "y", "x", "y", "x", "y", "y"];
const tones = ["#9faefb","#392ab2","#393ad5","#c6ff72","#ffb298","#8faaff","#c294df","#f1d884","#93d4b8","#97a6ff"];

entrances.forEach((axis, i) => {
  const selector = "#scene-" + i;
  const start = i * 2;
  timeline.from(selector + " .brand", { opacity: 0, y: -15, duration: .22 }, start + .10);
  timeline.from(selector + " .kicker", { opacity: 0, x: -28, duration: .26 }, start + .12);
  timeline.from(selector + " h1", { opacity: 0, [axis]: i % 2 ? -64 : 56, duration: .44, ease: "power3.out" }, start + .16);
  timeline.from(selector + " .art > *", { opacity: 0, scale: .86, rotation: i % 2 ? 9 : -7, duration: .66, ease: "back.out(1.35)" }, start + .10);
  timeline.from(selector + " .caption", { opacity: 0, y: 25, duration: .36 }, start + .26);
  timeline.from(selector + " .progress b", { scaleX: 0, transformOrigin: "left", duration: .48 }, start + .15);
  if (i > 0) {
    const wipe = "#wipe-" + i;
    timeline.fromTo(wipe, { xPercent: i % 2 ? -103 : 103 }, { xPercent: 0, backgroundColor: tones[i], duration: .1333333333, ease: "power2.in", immediateRender: false }, start - .1333333333);
    timeline.to(wipe, { xPercent: i % 2 ? 103 : -103, duration: .1666666667, ease: "power2.out" }, start);
  }
});
timeline.to(".opening .ring", { scale: 1.1, opacity: .65, stagger: .06, duration: 1.12 }, .62);
timeline.from(".columns i", { scaleY: .06, duration: .48, stagger: .075, ease: "power3.out" }, 8.44);
timeline.from(".edit .new", { scale: .76, duration: .44, ease: "back.out(1.6)" }, 6.46);
timeline.from(".closing .command", { opacity: 0, y: 38, duration: .43, ease: "power3.out" }, 18.33);
window.__timelines = { promo: timeline };
