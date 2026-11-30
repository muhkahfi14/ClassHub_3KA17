const { google } = require('googleapis');
const { Readable } = require('stream');
require('dotenv').config();

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  'https://developers.google.com/oauthplayground'
);

oauth2Client.setCredentials({
  refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
});

const drive = google.drive({ version: 'v3', auth: oauth2Client });

async function uploadToGoogleDrive(fileObject) {
  const bufferStream = new Readable();
  bufferStream.push(fileObject.buffer);
  bufferStream.push(null);

  const response = await drive.files.create({
    requestBody: {
      name: fileObject.originalname,
      parents: [process.env.GOOGLE_DRIVE_FOLDER_ID],
    },
    media: {
      mimeType: fileObject.mimetype,
      body: bufferStream,
    },
    fields: 'id, name, webViewLink',
  });

  // Beri izin baca publik via tautan agar seluruh mahasiswa 3KA17 bisa membuka file
  await drive.permissions.create({
    fileId: response.data.id,
    requestBody: {
      role: 'reader',
      type: 'anyone',
    },
  });

  return response.data;
}

module.exports = { uploadToGoogleDrive };