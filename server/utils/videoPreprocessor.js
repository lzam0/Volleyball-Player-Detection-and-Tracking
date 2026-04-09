const path = require('path');
const fs = require('fs');
const ffmpeg = require('fluent-ffmpeg');
const ffmpegPath = require('ffmpeg-static');
const ffprobePath = require('@ffprobe-installer/ffprobe').path;
ffmpeg.setFfmpegPath(ffmpegPath);
ffmpeg.setFfprobePath(ffprobePath);

// Preprocess video to H.264/AAC MP4, cap to 1080p, cap fps at 60
async function preprocessVideo(filePath) {
    try {
        // Probe video to get metadata
        const probe = await probeVideo(filePath);

        // Build options for ffmpeg
        const { filters, outputOptions, needsProcessing } = buildOptions(probe);

        // If no processing needed, return original path
        if (!needsProcessing) {
            return { finalPath: filePath, skipped: true };
        }

        // Run ffmpeg to process video
        const tmpPath = filePath + '.tmp.mp4';
        await runFfmpeg(filePath, tmpPath, filters, outputOptions);

        // Replace original file with processed file
        const finalPath = await replaceFile(filePath, tmpPath);
        return { finalPath, skipped: false };

    } catch (err) {
        // Error Message
        console.warn(`[preprocessVideo] Failed for ${filePath}: ${err.message}. Using original.`);
        return { finalPath: filePath, skipped: true, warning: err.message };
    }
}

// Probe video to get metadata
function probeVideo(filePath) {
    // Return a promise that resolves with the video metadata
    return new Promise((resolve, reject) => {

        // Use ffmpeg to probe the video
        ffmpeg.ffprobe(filePath, (err, metadata) => {

            // If error, reject the promise
            if (err) return reject(err);

            // Find video and audio streams
            const video = metadata.streams.find(s => s.codec_type === 'video') || {};
            const audio = metadata.streams.find(s => s.codec_type === 'audio') || {};

            // Extract fps
            const [num, den] = (video.r_frame_rate || '0/1').split('/').map(Number);

            // Resolve the promise with the video metadata
            resolve({
                height: video.height || 0,
                fps: den ? num / den : 0,
                videoCodec: video.codec_name || '',
                audioCodec: audio.codec_name || null,
                formatName: metadata.format?.format_name || '',
            });
        });
    });
}

// Build options for ffmpeg
function buildOptions(probe) {

    // Conditions that MUST be met for processing
    const needsScale      = probe.height > 1080;
    const needsFpsCap     = probe.fps > 60;
    const alreadyH264     = probe.videoCodec === 'h264';
    const alreadyAAC      = probe.audioCodec === 'aac' || probe.audioCodec === null;
    const alreadyMp4      = probe.formatName.includes('mp4') || probe.formatName.includes('mov');
    const needsProcessing = needsScale || needsFpsCap || !alreadyH264 || !alreadyAAC || !alreadyMp4;

    // Filters to apply
    const filters = needsScale ? ['scale=-2:1080'] : [];

    // Output options
    const outputOptions = [
        '-c:v', 'libx264', '-preset', 'fast', '-crf', '23',
        '-c:a', 'aac', '-b:a', '128k',
        '-movflags', '+faststart',
        '-map', '0:v:0', '-map', '0:a?',
    ];

    // Add fps cap if needed
    if (needsFpsCap) outputOptions.push('-r', '60');

    // Return the options
    return { filters, outputOptions, needsProcessing };
}

// Run ffmpeg to process video
function runFfmpeg(input, output, filters, options) {
    // Return a promise that resolves when ffmpeg completes
    return new Promise((resolve, reject) => {
        let cmd = ffmpeg(input);
        if (filters.length) cmd = cmd.videoFilters(filters);
        cmd.outputOptions(options).output(output)
            .on('end', resolve)
            .on('error', reject)
            .run();
    });
}

// Replace original file with processed file
async function replaceFile(originalPath, tmpPath) {
    // Get the directory and name of the original file
    const dir = path.dirname(originalPath);
    const name = path.basename(originalPath, path.extname(originalPath));
    const finalPath = path.join(dir, name + '.mp4');
    
    fs.unlinkSync(originalPath); // Delete original file
    fs.renameSync(tmpPath, finalPath); // Rename temporary file to final path
    return finalPath;
}

module.exports = { preprocessVideo };
