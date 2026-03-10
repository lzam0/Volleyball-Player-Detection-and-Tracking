const fs = require("fs");
const path = require("path");

const foldersToReset = ["storage"];

foldersToReset.forEach(folder => {
    const folderPath = path.join(__dirname, folder);

    if (fs.existsSync(folderPath)) {
        fs.rmSync(folderPath, { recursive: true, force: true });
        console.log(`🧹 Deleted ${folder}`);
    }

    fs.mkdirSync(folderPath, { recursive: true });
    console.log(`📁 Recreated ${folder}`);
});

console.log("✅ Local data reset complete.");