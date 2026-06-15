const fs = require('fs');
const https = require('https');
const path = require('path');

const lottieDir = path.join(__dirname, 'assets', 'lottie');
if (!fs.existsSync(lottieDir)) {
    fs.mkdirSync(lottieDir, { recursive: true });
}

const files = [
    { url: 'https://raw.githubusercontent.com/LottieFiles/lottie-react-native/master/example/js/animations/Watermelon.json', name: 'empty1.json' },
    { url: 'https://raw.githubusercontent.com/LottieFiles/lottie-react-native/master/example/js/animations/PinJump.json', name: 'empty2.json' },
    { url: 'https://raw.githubusercontent.com/LottieFiles/lottie-react-native/master/example/js/animations/TwitterHeart.json', name: 'empty3.json' },
    { url: 'https://assets5.lottiefiles.com/packages/lf20_8u9p8xly.json', name: 'onboarding.json' }
];

files.forEach(file => {
    https.get(file.url, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
            fs.writeFileSync(path.join(lottieDir, file.name), data);
            console.log('Downloaded', file.name);
        });
    }).on('error', err => console.error(err));
});
