import fs from 'fs';

async function testAPI() {
  const url = 'https://youtu.be/6dDJCzmxl2g?si=v_VdLTU198v7il_O';
  
  try {
    console.log("\nTesting YouTube oEmbed...");
    const res = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`);
    console.log("status:", res.status);
    const data = await res.json();
    console.log("data:", data);
  } catch (e) {
    console.log("error", e);
  }
}
testAPI();
