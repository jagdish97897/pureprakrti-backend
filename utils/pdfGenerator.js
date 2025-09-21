const puppeteer = require('puppeteer');
const AWS = require('aws-sdk');
require('dotenv').config();

// AWS S3 Configuration
AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY,
  secretAccessKey: process.env.AWS_SECRET_KEY,
  region: process.env.AWS_REGION
});

const s3 = new AWS.S3();

// PDF template
const pdfTemplate = ({ certificateNumber, certificateIssueDate, userName, vehicleNumber, co2Emission, baseUsername, time }) => `
<html>
  <head><meta charset="UTF-8"><title>CO2 Certificate</title></head>
  <body style="font-family: Arial, sans-serif; padding: 30px;">
    <h1>Certificate of CO2 Emission</h1>
    <p>Certificate Number: <b>${certificateNumber}</b></p>
    <p>Date: <b>${certificateIssueDate}</b> | Time: <b>${time}</b></p>
    <p>Vehicle Owner: <b>${userName || baseUsername}</b></p>
    <p>Vehicle Number: <b>${vehicleNumber}</b></p>
    <p>CO₂ Emission: <b>${(co2Emission / 1000).toFixed(1)} kg</b></p>
  </body>
</html>
`;

async function generatePDF({ id, certificateNumber, certificateIssueDate, userName, vehicleNumber, co2Emission, baseUsername }) {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();

  const issueDate = new Date(certificateIssueDate).toLocaleDateString('en-GB');
  const issueTime = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

  const htmlContent = pdfTemplate({
    certificateNumber,
    certificateIssueDate: issueDate,
    userName,
    vehicleNumber,
    co2Emission,
    baseUsername,
    time: issueTime
  });

  await page.setContent(htmlContent, { waitUntil: 'networkidle0' });

  const pdfBuffer = await page.pdf({ format: 'A4', printBackground: true });

  await browser.close();

  const params = {
    Bucket: process.env.AWS_BUCKET_NAME,
    Key: `certificates/${id}-${certificateNumber}.pdf`,
    Body: pdfBuffer,
    ContentType: 'application/pdf',
  };

  const uploadResponse = await s3.upload(params).promise();
  console.log("✅ PDF uploaded to S3:", uploadResponse.Location);

  return { url: uploadResponse.Location };
}

module.exports = { generatePDF };


// require('dotenv').config();
// const puppeteer = require('puppeteer');
// const AWS = require('aws-sdk');

// // AWS S3 Configuration
// AWS.config.update({
//     accessKeyId: process.env.AWS_ACCESS_KEY,
//     secretAccessKey: process.env.AWS_SECRET_KEY,
//     region: process.env.AWS_REGION
// });

// const s3 = new AWS.S3();

// // PDF HTML template
// const pdfTemplate = ({ certificateNumber, certificateIssueDate, userName, vehicleNumber, co2Emission, baseUsername, time }) => `
// <html>
//   <head>
//     <meta charset="UTF-8">
//     <title>CO2 Certificate</title>
//   </head>
//   <body style="font-family: Arial, sans-serif; padding: 30px;">
//     <h1>Certificate of CO2 Emission</h1>
//     <p>Certificate Number: <b>${certificateNumber}</b></p>
//     <p>Date: <b>${certificateIssueDate}</b> | Time: <b>${time}</b></p>
//     <p>Vehicle Owner: <b>${userName || baseUsername}</b></p>
//     <p>Vehicle Number: <b>${vehicleNumber}</b></p>
//     <p>CO₂ Emission: <b>${(co2Emission / 1000).toFixed(1)} kg</b></p>
//   </body>
// </html>
// `;

// // Generate PDF and upload to S3
// const generatePDF = async ({ id, certificateNumber, certificateIssueDate, userName, vehicleNumber, co2Emission, baseUsername }) => {
//   const browser = await puppeteer.launch({
//     headless: true,
//     args: ['--no-sandbox', '--disable-setuid-sandbox'],
//   });
//   const page = await browser.newPage();

//   const issueDate = new Date(certificateIssueDate).toLocaleDateString('en-GB');
//   const issueTime = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

//   const htmlContent = pdfTemplate({
//     certificateNumber,
//     certificateIssueDate: issueDate,
//     userName,
//     vehicleNumber,
//     co2Emission,
//     baseUsername,
//     time: issueTime,
//   });

//   await page.setContent(htmlContent, { waitUntil: 'networkidle0' });

//   const pdfBuffer = await page.pdf({
//     format: 'A4',
//     printBackground: true,
//     preferCSSPageSize: true,
//     width: '210mm',
//     height: '297mm',
//     margin: { top: '0mm', right: '0mm', bottom: '0mm', left: '0mm' },
//     pageRanges: '1',
//   });

//   await browser.close();

//   if (!pdfBuffer || pdfBuffer.length === 0) throw new Error("PDF buffer is empty!");

//   const params = {
//     Bucket: process.env.AWS_BUCKET_NAME,
//     Key: `certificates/${id}-${certificateNumber}.pdf`,
//     Body: pdfBuffer,
//     ContentType: 'application/pdf',
//   };

//   try {
//     const uploadResponse = await s3.upload(params).promise();
//     console.log("✅ PDF uploaded to S3:", uploadResponse);
//     return { url: uploadResponse.Location };
//   } catch (error) {
//     console.error("❌ S3 Upload Failed:", error);
//     throw new Error("PDF upload to S3 failed");
//   }
// };

// module.exports.generatePDF = generatePDF;


// require('dotenv').config();
// const puppeteer = require('puppeteer');
// const AWS = require('aws-sdk');

// // AWS S3 Configuration
// AWS.config.update({
//     accessKeyId: process.env.AWS_ACCESS_KEY,
//     secretAccessKey: process.env.AWS_SECRET_KEY,
//     region: process.env.AWS_REGION
// });

// const s3 = new AWS.S3();

// const pdfTemplate = ({ certificateNumber, certificateIssueDate, userName, vehicleNumber, co2Emission, baseUsername, time }) => `
// <html>
//   ...
//   <p style="margin:0; font-size:16px;">Certificate Number: <b>${certificateNumber}</b></p>
//   <p style="margin:0; font-size:16px;">Date: <b>${certificateIssueDate}</b> | Time: <b>${time}</b></p>
//   ...
//   <p style="font-size:18px;">CO₂ Emission: <b>${(co2Emission / 1000).toFixed(1)} kg</b></p>
//   ...
// </html>
// `;


// // Upload to AWS S3
// const uploadPDFToS3 = async (pdfBuffer) => {
//     const params = {
//         Bucket: process.env.AWS_BUCKET_NAME,
//         Key: `certificates/${Date.now()}-certificate.pdf`,
//         Body: pdfBuffer,
//         ContentType: 'application/pdf',
//     };

//     try {
//         const uploadResponse = await s3.upload(params).promise();
//         // console.log('PDF URL:', uploadResponse.Location);
//         return { message: 'Upload successful', url: uploadResponse.Location };
//     } catch (error) {
//         console.error('S3 Upload Error:', error);
//         throw new Error('Failed to upload PDF');
//     }
// };


// const generatePDF = async ({
//   id,
//   certificateNumber,
//   certificateIssueDate,
//   userName,
//   vehicleNumber,
//   co2Emission,
//   baseUsername
// }) => {
//   const browser = await puppeteer.launch({
//     headless: true,
//     args: ['--no-sandbox', '--disable-setuid-sandbox'],
//   });

//   const page = await browser.newPage();

//   // Format date/time
//   const issueDate = new Date(certificateIssueDate).toLocaleDateString('en-GB');
//   const issueTime = new Date().toLocaleTimeString('en-GB', {
//     hour: '2-digit',
//     minute: '2-digit',
//   });

//   const htmlContent = pdfTemplate({
//     certificateNumber,
//     certificateIssueDate: issueDate,
//     userName,
//     vehicleNumber,
//     co2Emission,
//     baseUsername,
//     time: issueTime,
//   });

//   await page.setContent(htmlContent, { waitUntil: 'networkidle0' });

//   const pdfBuffer = await page.pdf({
//     format: 'A4',
//     printBackground: true,
//     preferCSSPageSize: true,
//     width: '210mm',
//     height: '297mm',
//     margin: { top: '0mm', right: '0mm', bottom: '0mm', left: '0mm' },
//     pageRanges: '1',
//   });

//   await browser.close();

//   // ✅ Always include id in S3 key
//   const params = {
//     Bucket: process.env.AWS_BUCKET_NAME,
//     Key: `certificates/${id}-${certificateNumber}.pdf`,
//     Body: pdfBuffer,
//     ContentType: 'application/pdf',
//   };

//   const uploadResponse = await s3.upload(params).promise();

//   console.log("✅ PDF uploaded to:", uploadResponse.Location);

//   return { url: uploadResponse.Location };
// };




// // Export the function
// module.exports.generatePDF = generatePDF;