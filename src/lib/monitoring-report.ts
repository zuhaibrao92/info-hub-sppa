
import { RecordData } from './firebase/firestore';
import { format } from 'date-fns';
import { Document, Packer, Paragraph, Table, TableCell, TableRow, VerticalAlign, TextRun, AlignmentType, WidthType, BorderStyle, ImageRun } from 'docx';
import { saveAs } from 'file-saver';

// Helper function to convert a File or a URL to an ArrayBuffer
const getImageBuffer = async (imageSource: File | string): Promise<ArrayBuffer | string> => {
    // If it's a string, it could be a URL or a placeholder.
    if (typeof imageSource === 'string') {
        // If it's a placeholder like "captured_image_...", just return it as a string for display
        if (imageSource.startsWith('captured_image_')) {
            return imageSource;
        }
        // Otherwise, assume it's a URL and try to fetch it.
        try {
            const response = await fetch(imageSource);
            if (!response.ok) throw new Error(`Failed to fetch image from URL: ${imageSource}`);
            return response.arrayBuffer();
        } catch (e) {
             console.error("CORS or network error fetching image:", e);
             return "Error: Could not download image"; // Return an error string
        }
    } else {
        // If it's a File object, read it into an ArrayBuffer.
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as ArrayBuffer);
            reader.onerror = reject;
            reader.readAsArrayBuffer(imageSource);
        });
    }
};

/**
 * Generates a DOCX monitoring report and triggers a download.
 * @param record The RecordData object for the batch.
 * @param comments The visitor's comments.
 * @param imageSources An array of uploaded image files or existing image URLs/placeholders.
 */
export const generateMonitoringReport = async (record: RecordData, comments: string, imageSources: (File | string)[]) => {
    try {
        const imageContents = await Promise.all(imageSources.map(src => getImageBuffer(src)));
        const visitDate = record.monitoring_visit_date ? format(new Date(record.monitoring_visit_date), 'do MMMM, yyyy') : format(new Date(), 'do MMMM, yyyy');
        const locationText = record.monitoring_location 
            ? `Lat: ${record.monitoring_location.lat.toFixed(5)}, Lng: ${record.monitoring_location.lng.toFixed(5)}`
            : 'Not available';

        const docChildren: (Paragraph | Table)[] = [
            new Paragraph({ text: "Monitoring Visit Report", style: "Title" }),

            // --- Basic Details Table ---
            new Paragraph({ text: "1. Batch Information", style: "Heading1" }),
            new Table({
                width: { size: 100, type: WidthType.PERCENTAGE },
                columnWidths: [30, 70],
                rows: [
                    createDetailRow("Visit Date:", visitDate),
                    createDetailRow("Centre Code:", record.centre_code),
                    createDetailRow("District:", record.district),
                    createDetailRow("Trade Name:", record.trade_name),
                    createDetailRow("Venue:", record.centre_venue_location),
                    createDetailRow("Start Date:", record.start_date ? format(new Date(record.start_date), 'dd-MM-yyyy') : 'N/A'),
                    createDetailRow("End Date:", record.end_date ? format(new Date(record.end_date), 'dd-MM-yyyy') : 'N/A'),
                    createDetailRow("Visit Location:", locationText),
                ],
            }),

            // --- Visitor Comments ---
            new Paragraph({ text: "2. Visitor Comments & Observations", style: "Heading1" }),
            new Paragraph({
                text: comments || "No comments provided.",
                alignment: AlignmentType.JUSTIFIED,
            }),

             // --- Center Image ---
            new Paragraph({ text: "3. Center Photograph(s)", style: "Heading1" }),
        ];
        
        // --- Dynamic Image Collage Table ---
        if (imageContents.length > 0) {
            const imageRows: TableRow[] = [];
            
            const createImageCell = (content: ArrayBuffer | string) => {
                const cellChildren = typeof content === 'string'
                    ? [new Paragraph({ text: "Image Placeholder", alignment: AlignmentType.CENTER })] // Placeholder for string URLs/errors
                    : [new Paragraph({ children: [new ImageRun({ data: content, transformation: { width: 250, height: 180 } })], alignment: AlignmentType.CENTER })];
                
                return new TableCell({
                    children: cellChildren,
                    borders: { top: { style: BorderStyle.SINGLE }, bottom: { style: BorderStyle.SINGLE }, left: { style: BorderStyle.SINGLE }, right: { style: BorderStyle.SINGLE } },
                    verticalAlign: VerticalAlign.CENTER,
                    margins: { top: 100, bottom: 100 }
                });
            };
            
            if (imageContents.length === 1) {
                // Single image, centered
                imageRows.push(new TableRow({ children: [ createImageCell(imageContents[0]) ] }));
            } else {
                 // 2, 3, or 4 images, use a 2-column layout
                for (let i = 0; i < imageContents.length; i += 2) {
                    const imageCells: TableCell[] = [];
                    imageCells.push(createImageCell(imageContents[i]));

                    if (i + 1 < imageContents.length) {
                        imageCells.push(createImageCell(imageContents[i + 1]));
                    } else {
                        // For odd numbers (like 3), add an empty cell to complete the row
                        imageCells.push(new TableCell({ children: [new Paragraph('')], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } }));
                    }
                    imageRows.push(new TableRow({ children: imageCells }));
                }
            }

            docChildren.push(new Table({
                width: { size: 100, type: WidthType.PERCENTAGE },
                columnWidths: imageContents.length === 1 ? [100] : [50, 50],
                rows: imageRows,
            }));
        } else {
            docChildren.push(new Paragraph({ text: "No images were provided for this visit.", alignment: AlignmentType.CENTER }));
        }

        const doc = new Document({
            styles: {
                default: { document: { run: { font: "Calibri", size: 24 } } }, // 12pt
                paragraphStyles: [
                    { id: "Title", name: "Title", run: { size: 32, bold: true, underline: { type: "single" } }, paragraph: { alignment: AlignmentType.CENTER, spacing: { after: 400 } } },
                    { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", run: { size: 28, bold: true }, paragraph: { spacing: { before: 400, after: 200 } } },
                ]
            },
            sections: [{
                properties: {
                    page: { margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } },
                },
                children: docChildren,
            }],
        });

        const blob = await Packer.toBlob(doc);
        const fileName = `Monitoring_Report_${record.centre_code}_${format(new Date(), 'yyyy-MM-dd')}.docx`;
        saveAs(blob, fileName);
    } catch (error) {
        console.error("Error generating monitoring report:", error);
        throw error;
    }
};

function createDetailRow(label: string, value: string): TableRow {
    return new TableRow({
        children: [
            new TableCell({
                children: [new Paragraph({ children: [new TextRun({ text: label, bold: true })] })],
                borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } },
                verticalAlign: VerticalAlign.CENTER,
            }),
            new TableCell({
                children: [new Paragraph(value)],
                borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } },
                verticalAlign: VerticalAlign.CENTER,
            }),
        ],
    });
}
