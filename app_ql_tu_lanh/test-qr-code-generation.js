const fs = require('fs');
const { Jimp } = require('jimp');
const { QRCodeWriter } = require('@zxing/library');

async function generateQR() {
  const text = '6321287818'; // The code from Vinamilk label
  const qr = await Jimp.create(200, 200, Jimp.rgbToHex(255, 255, 255));
  const qrCode = await Jimp.create(200, 200, Jimp.rgbToHex(0, 0, 0));
  
  // Generate QR code using ZXing
  const writer = new QRCodeWriter();
  const bitmap = await writer.write(text, 300, 200);
  
  // Convert to Jimp
  const qrImg = await Jimp.create(200, 200, Jimp.rgbToHex(255, 255, 255));
  const bitmap = await Jimp.fromImage(bitmap);
  await qrImg.bitmap = bitmap;
  
  await qrImg.write('/home/thien/test-qr.png');
  console.log('QR code generated at /home/thien/test-qr.png');
}

generateQR().catch(console.error);