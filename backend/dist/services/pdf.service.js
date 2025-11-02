"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateCaseReport = generateCaseReport;
const pdf_lib_1 = require("pdf-lib");
/**
 * Generate a PDF report for a personal injury case
 */
function generateCaseReport(submission) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            // Create a new PDF document
            const pdfDoc = yield pdf_lib_1.PDFDocument.create();
            // Add a page to the document
            const page = pdfDoc.addPage(pdf_lib_1.PageSizes.Letter);
            const { width, height } = page.getSize();
            // Load fonts
            const helveticaFont = yield pdfDoc.embedFont(pdf_lib_1.StandardFonts.Helvetica);
            const helveticaBold = yield pdfDoc.embedFont(pdf_lib_1.StandardFonts.HelveticaBold);
            const timesRoman = yield pdfDoc.embedFont(pdf_lib_1.StandardFonts.TimesRoman);
            // Define colors
            const primaryColor = (0, pdf_lib_1.rgb)(0.13, 0.29, 0.58); // Navy blue
            const secondaryColor = (0, pdf_lib_1.rgb)(0.54, 0.76, 0.29); // Green
            const textColor = (0, pdf_lib_1.rgb)(0.2, 0.2, 0.2); // Dark gray
            // Add placeholder letterhead
            page.drawRectangle({
                x: 50,
                y: height - 100,
                width: width - 100,
                height: 50,
                color: primaryColor,
            });
            page.drawText('LAW FIRM LETTERHEAD', {
                x: width / 2 - helveticaBold.widthOfTextAtSize('LAW FIRM LETTERHEAD', 24) / 2,
                y: height - 75,
                size: 24,
                font: helveticaBold,
                color: (0, pdf_lib_1.rgb)(1, 1, 1),
            });
            // Add report title
            page.drawText('PERSONAL INJURY SETTLEMENT EVALUATION', {
                x: width / 2 - helveticaBold.widthOfTextAtSize('PERSONAL INJURY SETTLEMENT EVALUATION', 16) / 2,
                y: height - 150,
                size: 16,
                font: helveticaBold,
                color: primaryColor,
            });
            // Add client information
            page.drawText(`CLIENT: ${submission.fullName}`, {
                x: 50,
                y: height - 190,
                size: 14,
                font: helveticaBold,
                color: textColor,
            });
            page.drawText(`DATE: ${new Date().toLocaleDateString()}`, {
                x: 50,
                y: height - 210,
                size: 12,
                font: helveticaFont,
                color: textColor,
            });
            // Add settlement range section
            page.drawText('ESTIMATED SETTLEMENT RANGE', {
                x: 50,
                y: height - 250,
                size: 14,
                font: helveticaBold,
                color: primaryColor,
            });
            const formattedLow = formatCurrency(submission.settlementRange.low);
            const formattedHigh = formatCurrency(submission.settlementRange.high);
            page.drawText(`${formattedLow} - ${formattedHigh}`, {
                x: 50,
                y: height - 275,
                size: 18,
                font: helveticaBold,
                color: secondaryColor,
            });
            // Add settlement score visualization
            yield drawSettlementScore(page, submission.settlementScore, width, height - 325);
            // Add rationale
            page.drawText('RATIONALE', {
                x: 50,
                y: height - 380,
                size: 14,
                font: helveticaBold,
                color: primaryColor,
            });
            const wrappedRationale = wrapText(submission.settlementRationale, 80);
            let yPosition = height - 405;
            wrappedRationale.forEach(line => {
                page.drawText(line, {
                    x: 50,
                    y: yPosition,
                    size: 12,
                    font: timesRoman,
                    color: textColor,
                });
                yPosition -= 20;
            });
            // Add similar cases section
            page.drawText('SIMILAR CASES WON BY OUR FIRM', {
                x: 50,
                y: yPosition - 30,
                size: 14,
                font: helveticaBold,
                color: primaryColor,
            });
            yPosition -= 60;
            submission.similarCases.forEach((similarCase, index) => {
                const caseTitle = `${index + 1}. ${similarCase.title} — ${formatCurrency(similarCase.outcome)}`;
                page.drawText(caseTitle, {
                    x: 50,
                    y: yPosition,
                    size: 12,
                    font: helveticaBold,
                    color: textColor,
                });
                yPosition -= 20;
                page.drawText(similarCase.summary, {
                    x: 70,
                    y: yPosition,
                    size: 11,
                    font: timesRoman,
                    color: textColor,
                });
                yPosition -= 30;
            });
            // Add footer
            const footerText = 'CONFIDENTIAL - FOR CLIENT EVALUATION PURPOSES ONLY';
            page.drawText(footerText, {
                x: width / 2 - helveticaFont.widthOfTextAtSize(footerText, 10) / 2,
                y: 30,
                size: 10,
                font: helveticaFont,
                color: primaryColor,
            });
            // Save the PDF
            const pdfBytes = yield pdfDoc.save();
            return Buffer.from(pdfBytes);
        }
        catch (error) {
            console.error('Error generating PDF:', error);
            throw new Error('Failed to generate PDF report');
        }
    });
}
/**
 * Format currency values
 */
function formatCurrency(value) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(value);
}
/**
 * Draw settlement score visualization
 */
function drawSettlementScore(page, score, pageWidth, yPosition) {
    return __awaiter(this, void 0, void 0, function* () {
        // Draw score label
        page.drawText('SETTLEMENT SCORE', {
            x: 50,
            y: yPosition + 25,
            size: 12,
            font: yield page.doc.embedFont(pdf_lib_1.StandardFonts.HelveticaBold),
            color: (0, pdf_lib_1.rgb)(0.2, 0.2, 0.2),
        });
        // Draw score
        page.drawText(`${score}/100`, {
            x: pageWidth - 100,
            y: yPosition + 25,
            size: 14,
            font: yield page.doc.embedFont(pdf_lib_1.StandardFonts.HelveticaBold),
            color: getScoreColor(score),
        });
        // Draw background bar
        const barWidth = pageWidth - 100;
        const barHeight = 20;
        page.drawRectangle({
            x: 50,
            y: yPosition,
            width: barWidth,
            height: barHeight,
            color: (0, pdf_lib_1.rgb)(0.9, 0.9, 0.9),
            borderColor: (0, pdf_lib_1.rgb)(0.7, 0.7, 0.7),
            borderWidth: 1,
        });
        // Draw score fill
        const fillWidth = (score / 100) * barWidth;
        page.drawRectangle({
            x: 50,
            y: yPosition,
            width: fillWidth,
            height: barHeight,
            color: getScoreColor(score),
        });
    });
}
/**
 * Get color based on score value
 */
function getScoreColor(score) {
    if (score < 30) {
        return (0, pdf_lib_1.rgb)(0.9, 0.3, 0.2); // Red
    }
    else if (score < 70) {
        return (0, pdf_lib_1.rgb)(0.95, 0.65, 0.2); // Orange/Yellow
    }
    else {
        return (0, pdf_lib_1.rgb)(0.3, 0.7, 0.3); // Green
    }
}
/**
 * Wrap text to fit width
 */
function wrapText(text, maxCharsPerLine) {
    const words = text.split(' ');
    const lines = [];
    let currentLine = '';
    words.forEach(word => {
        if ((currentLine + word).length <= maxCharsPerLine) {
            currentLine += (currentLine ? ' ' : '') + word;
        }
        else {
            lines.push(currentLine);
            currentLine = word;
        }
    });
    if (currentLine) {
        lines.push(currentLine);
    }
    return lines;
}
