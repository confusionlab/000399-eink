# Shared Whiteboard

My final project is a pair of little color e-ink frames, one on my desk in New York and one on my brother's desk in Jeju, that always show the same shared drawing, so whatever either of us draws on our iPad shows up on both frames.

# Project summary

This is a really small, really personal project. I have a nine-year-old brother, and we grew up in an artist family, so drawing has always been our thing. I used to carry this tiny sketchbook in my pocket, and wherever we were, in the back of a taxi, waiting in line, whatever, we'd just pass it back and forth and draw. Then I moved to New York and he moved to Jeju Island, and my parents told me he kind of stopped drawing after I left. That made me sad.

On top of that, the time difference makes it really hard to stay in touch. Daylight saving makes it even worse, and our schedules almost never line up for FaceTime. So I wanted something that doesn't need us to be awake at the same time. I can add to the drawing before I go to bed, he sees it when he wakes up, and whatever he adds is waiting for me in the morning.

What I made is basically one shared whiteboard that lives on two desks. Each of us has a small 3D-printed frame with a color e-ink screen inside it, run by a Raspberry Pi. We draw on our own iPads through a simple web app, and both frames are always synced, so they're always showing the same board. I went with color e-ink on purpose, because he loves drawing in color, and e-ink just feels calm, more like paper sitting on a desk than another glowing screen. The web app is built with React, Convex handles the backend and the live syncing, and it's all hosted on Vercel.

The goal was really two things. First, I wanted him to feel connected to me and to remember me, because a year is a really long time when you're nine. A physical object sitting on his desk is way easier for a kid to connect with than another app. Second, I wanted him to start drawing again, to feel creative and like he has somewhere to put his ideas. It's an audience of one, really two, just me and him.

# Process

I started with the software, because that's the part I was most comfortable with. Putting together a simple React drawing page and connecting it to Convex was actually pretty smooth, since Convex has live syncing built in, so I didn't have to build any real-time stuff myself. Deploying on Vercel was easy too.

The hardware was harder. I originally wanted to use a Raspberry Pi Zero because it's tiny, but they were sold out everywhere, so I switched to a B+, which is bigger and meant the frame had to be designed around it.

Wi-Fi setup was another tricky part. I didn't want to have to plug the Pi into an external KVM every time it needed to join a new network, especially since one of these is going all the way to Jeju. So I asked Claude to help me build a QR code to Wi-Fi credential relay, so the frame can get new Wi-Fi details from a QR code instead of needing a keyboard and monitor.

The biggest struggle by far was 3D printing the frame. I'd never done it before, so it was a lot of learning from scratch: modeling it, getting the measurements right so the screen and the Pi actually fit, and reprinting when things came out wrong. It was frustrating at times, but it was also the part I'm proudest of because I learned a completely new skill.

# Play Testing

I play tested it with a friend. They told me the whole experience felt pretty intuitive, which was great to hear, but they asked for an undo button. So I added one. That turned out to be a bigger change than it sounds, because to undo I needed to store each stroke as its own separate snapshot, and that meant redesigning the architecture. Claude helped me work through that redesign too.

# Code references

Pimoroni's Inky library and its "Getting Started with Inky Impression" guide, which shows how to attach the display to the Pi, install the Inky Python library, and run its examples: [https://learn.pimoroni.com/article/getting-started-with-inky-impression](https://learn.pimoroni.com/article/getting-started-with-inky-impression)

Pimoroni's Inky library on GitHub: [https://github.com/pimoroni/inky](https://github.com/pimoroni/inky)

React documentation for building the drawing page

P5 reference for drawing pad

Convex docs and quickstart tutorials for the backend and real-time sync

Claude, for the QR code Wi-Fi relay and the undo/snapshot redesign

# Drawing Code

```
let strokes = []   // finished strokes, kept so undo can redraw
let current = null // the stroke being drawn
let tool = 'pen'

function setup() {
  createCanvas(600, 400)
  strokeCap(ROUND)
  strokeJoin(ROUND)
  noFill()
}

function draw() {
  background(255)
  for (const s of strokes) drawStroke(s)
  if (current) drawStroke(current)
}

function drawStroke(s) {
  if (s.tool === 'eraser') {
    stroke(255)
    strokeWeight(24)
  } else {
    stroke(s.color)
    strokeWeight(4)
  }
  const pts = s.points
  beginShape()
  curveVertex(pts[0].x, pts[0].y) // repeat the ends so curveVertex draws them
  for (const p of pts) curveVertex(p.x, p.y)
  curveVertex(pts[pts.length - 1].x, pts[pts.length - 1].y)
  endShape()
}

function mousePressed() {
  current = { tool, color: '#000', points: [{ x: mouseX, y: mouseY }] }
}

function mouseDragged() {
  current?.points.push({ x: mouseX, y: mouseY })
}

function mouseReleased() {
  if (current) strokes.push(current)
  current = null
}

function keyPressed() {
  if (key === 'z') strokes.pop()            // undo
  if (key === 'e') tool = tool === 'pen' ? 'eraser' : 'pen'
  if (key === 's') saveCanvas('drawing', 'png')
}
```

# Syncing Code

```
const blob = await exportPng(items, drawingRef.current?.canvas() ?? null)
const uploadUrl = await generateUploadUrl({ passcode })
const res = await fetch(uploadUrl, { method: 'POST', headers: { 'Content-Type': 'image/png' }, body: blob })
const { storageId } = await res.json()
await createPost({ passcode, storageId })

// convex/posts.ts: newest post that isn't archived, which the Pis subscribe to
export const latest = query({
  args: {},
  handler: async (ctx) => {
    const post = await ctx.db
      .query("posts")
      .withIndex("by_archivedAt", (q) => q.eq("archivedAt", undefined))
      .order("desc")
      .first();
    return post && { id: post._id, createdAt: post._creationTime };
  },
});
```

# Next steps

If I had more time, I'd make the frame smaller and cleaner, probably by switching to a Pi Zero once I can actually find one. I'd love to add a little notification, like a soft light or sound, so he knows when something new was drawn. I'd also want to save all our drawings into some kind of shared gallery, so we end up with a collection of everything we made together while we were apart. And of course, the real next step is actually getting it into my brother's hands and testing it with him.
