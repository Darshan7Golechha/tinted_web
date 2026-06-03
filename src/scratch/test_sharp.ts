import sharp from 'sharp'

async function testSharp() {
  try {
    const buffer = Buffer.alloc(100)
    await sharp(buffer).stats()
    console.log('Sharp is working')
  } catch (err) {
    console.error('Sharp error:', err)
  }
}

testSharp()
