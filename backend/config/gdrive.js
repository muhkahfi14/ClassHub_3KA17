const path = require('path');
const { google } = require('googleapis');
const { Readable } = require('stream');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

function createDriveClient() {
  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    'https://developers.google.com/oauthplayground'
  );

  oauth2Client.setCredentials({
    refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
  });

  return google.drive({ version: 'v3', auth: oauth2Client });
}

async function uploadToGoogleDrive(fileObject) {
  if (
    !process.env.GOOGLE_CLIENT_ID ||
    !process.env.GOOGLE_CLIENT_SECRET ||
    !process.env.GOOGLE_REFRESH_TOKEN ||
    !process.env.GOOGLE_DRIVE_FOLDER_ID
  ) {
    throw new Error('Konfigurasi Google Drive API di backend/.env belum lengkap.');
  }

  const drive = createDriveClient();
  const bufferStream = new Readable();
  bufferStream.push(fileObject.buffer);
  bufferStream.push(null);

  let response;
  try {
    response = await drive.files.create({
      requestBody: {
        name: fileObject.originalname,
        parents: [process.env.GOOGLE_DRIVE_FOLDER_ID],
      },
      media: {
        mimeType: fileObject.mimetype || 'application/octet-stream',
        body: bufferStream,
      },
      fields: 'id, name, webViewLink',
      supportsAllDrives: true,
    });
  } catch (err) {
    const oauthErr = err.response?.data?.error;
    if (oauthErr === 'invalid_client' || oauthErr === 'invalid_grant') {
      throw new Error(
        `Kredensial Google Drive OAuth (${oauthErr}) di backend/.env tidak valid atau kedaluwarsa. Perbarui GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET / GOOGLE_REFRESH_TOKEN, atau gunakan mode Tautan Manual.`
      );
    }
    throw err;
  }

  // Beri izin baca publik via tautan agar seluruh mahasiswa 3KA17 bisa membuka file
  try {
    await drive.permissions.create({
      fileId: response.data.id,
      requestBody: {
        role: 'reader',
        type: 'anyone',
      },
      supportsAllDrives: true,
    });
  } catch (permErr) {
    // Hapus file yang sudah terunggah agar tidak menjadi orphan jika izin gagal diset
    await drive.files.delete({ fileId: response.data.id, supportsAllDrives: true }).catch(() => {});
    throw permErr;
  }

  return response.data;
}

module.exports = { uploadToGoogleDrive };
