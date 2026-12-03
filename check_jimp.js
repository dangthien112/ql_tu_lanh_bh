const { Jimp } = require('jimp');

async function checkJimp() {
  const img = new Jimp({ width: 10, height: 10, color: 0xffffffff });
  console.log('Methods on Jimp instance:');
  const methods = Object.getOwnPropertyNames(Object.getPrototypeOf(img))
    .filter(m => typeof img[m] === 'function' && m !== 'constructor');
  console.log(methods.join(', '));

  // Test grayscale
  console.log('\nTesting grayscale...');
  try {
    const gray = img.clone();
    console.log('clone type:', typeof gray);
    if (typeof gray.grayscale === 'function') {
      gray.grayscale();
      console.log('grayscale works!');
    } else {
      console.log('no grayscale method on clone');
    }
  } catch(e) {
    console.log('Error with clone/grayscale:', e.message);
  }

  // Try direct grayscale
  console.log('\nTesting direct grayscale...');
  try {
    img.grayscale();
    console.log('direct grayscale works!');
  } catch(e) {
    console.log('Error with direct grayscale:', e.message);
  }
}

checkJimp().catch(console.error);
