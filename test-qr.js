const fs = require('fs');
const { createCanvas } = require('canvas'); // Note: 'canvas' package might be needed for Node.js environment

// Assuming jsQR is installed in node_modules (server-side)
try {
  const jsQR = require('jsqr');
  
  // Read a test image (you would need an actual QR code image file)
  // For this test, let's assume you have a file named qr-test.png in the project root
  const imageDataPath = './uploads/test-qr-code.png'; 
  
  if (!fs.existsSync(imageDataPath)) {
      console.log("Please provide a test QR code image at:", imageDataPath);
      process.exit(1);
  }

  const buffer = fs.readFileSync(imageDataPath);
  const canvas = createCanvas(100, 100); // Create a dummy canvas, jsQR doesn't strictly need it but some environments do
  const ctx = canvas.getContext('2d');
  
  // Load image into canvas (this part is complex in pure Node without proper image loading libraries like sharp)
  // jsQR in Node usually expects a Uint8Array of raw pixel data (RGBA format).
  // We would need to decode the PNG/JPG and extract RGBA pixels.
  // This requires libraries like 'sharp' or 'png-js'.
  
  console.log("Node.js test for jsQR requires image decoding library (e.g., sharp) to get raw pixel data.");
  console.log("The main issue was likely in the client-side React component.");
  
} catch (error) {
    console.error("Error in Node.js test setup:", error);
}
