
import { RecordData } from './firebase/firestore';
import { format, addDays, addMonths } from 'date-fns';
import { Document, Packer, Paragraph, Table, TableCell, TableRow, VerticalAlign, TextRun, AlignmentType, WidthType, Header, Footer } from 'docx';
import { saveAs } from 'file-saver';

/**
 * Generates the Approval Letter DOCX file and triggers a download.
 * @param records An array of RecordData objects for the submitted batches.
 */
export const generateApprovalLetter = async (records: RecordData[]) => {
    if (!records || records.length === 0) {
        console.error("No records provided for approval letter.");
        return;
    }

    try {
        const today = new Date();
        const officeLetterDate = format(new Date(), 'dd-MM-yyyy'); // Assuming submission letter date is today
        const approvalDate = format(today, "do MMMM, yyyy"); // e.g., 31st December, 2021
        const startDate = addDays(today, 2);
        const endDate = addMonths(startDate, 3);
        const formattedStartDate = format(startDate, 'dd-MM-yyyy');
        const formattedEndDate = format(endDate, 'dd-MM-yyyy');

        // Assuming all records are from the same district for the subject line
        const districtName = records[0]?.district || 'Selected';
        const totalBatches = records.length.toString().padStart(2, '0');

        const doc = new Document({
            styles: {
                default: {
                    document: { run: { font: "Times New Roman", size: 24 } },
                },
            },
            sections: [{
                properties: {
                    page: { margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } },
                },
                headers: {
                    default: new Header({
                        children: [
                            new Table({
                                width: { size: 100, type: WidthType.PERCENTAGE },
                                columnWidths: [25, 75],
                                borders: {
                                    top: { style: "none", size: 0, color: "FFFFFF" },
                                    bottom: { style: "none", size: 0, color: "FFFFFF" },
                                    left: { style: "none", size: 0, color: "FFFFFF" },
                                    right: { style: "none", size: 0, color: "FFFFFF" },
                                    insideHorizontal: { style: "none", size: 0, color: "FFFFFF" },
                                    insideVertical: { style: "none", size: 0, color: "FFFFFF" },
                                },
                                rows: [
                                    new TableRow({
                                        children: [
                                            new TableCell({
                                                // This cell is the placeholder for the logo
                                                children: [new Paragraph(" ")],
                                                verticalAlign: VerticalAlign.CENTER,
                                            }),
                                            new TableCell({
                                                children: [
                                                    new Paragraph({ text: "No. SPPAP / PMU / 10(3)/VOL-I / 2021 /", alignment: AlignmentType.CENTER }),
                                                    new Paragraph({ text: "GOVERNMENT OF THE PUNJAB", alignment: AlignmentType.CENTER, style: "default" }),
                                                    new Paragraph({ text: "PLANNING & DEVELOPMENT BOARD", alignment: AlignmentType.CENTER, style: "default" }),
                                                    new Paragraph({ text: "SOUTHERN PUNJAB POVERTY ALLEVIATION PROJECT", alignment: AlignmentType.CENTER, style: "default" }),
                                                ],
                                                verticalAlign: VerticalAlign.TOP,
                                            }),
                                        ]
                                    })
                                ]
                            })
                        ]
                    })
                },
                footers: {
                    default: new Footer({
                        children: [
                            new Paragraph({ text: `House No. 15-II/A, Sarwar Shaheed Road, Model Town-A, Bahawalpur.`, alignment: AlignmentType.CENTER, style: "default" }),
                            new Paragraph({ text: `Email Address: sppap.pdpnd@gmail.com  Phone No. 062-9255540, Fax: 062-9255542`, alignment: AlignmentType.CENTER, style: "default" }),
                        ],
                    })
                },
                children: [
                    new Paragraph({ text: `Dated: Bahawalpur, ${approvalDate}`, alignment: AlignmentType.RIGHT, spacing: { before: 200, after: 200 } }),
                    new Paragraph({ text: "To", spacing: { after: 200 } }),
                    new Paragraph({ text: "Ms. Sammar Qureshi," }),
                    new Paragraph({ text: "Project Coordinator VTO," }),
                    new Paragraph({ text: "Institute of Rural Management (IRM)," }),
                    new Paragraph({ text: "Bahawalpur.", spacing: { after: 200 } }),

                    new Paragraph({
                        children: [
                            new TextRun({ text: "Subject:", bold: true }),
                            new TextRun({ text: `\tAPPROVAL REGARDING ${totalBatches} BATCHES OF VTO FOR ${districtName.toUpperCase()} DISTRICT`, bold: true, underline: { type: "single" } })
                        ],
                        spacing: { after: 200 }
                    }),

                    new Paragraph({
                        children: [
                            new TextRun("Please refer to your Office Letter no. Out/SPPAP/IRM-VTO-056/21, Dated: "),
                            new TextRun(`${officeLetterDate} on the subject cited as above and the approval of following ${totalBatches} batches are hereby accorded to proceed further regarding Vocational Training:`),
                        ],
                        alignment: AlignmentType.JUSTIFIED,
                        spacing: { after: 200 }
                    }),

                    createApprovalTable(records, formattedStartDate, formattedEndDate),

                    new Paragraph({ text: " ", spacing: { after: 600 } }),
                    
                    new Paragraph({ text: "MUHAMMAD SAGHIR", alignment: AlignmentType.RIGHT }),
                    new Paragraph({ text: "PROJECT DIRECTOR", bold: true, alignment: AlignmentType.RIGHT }),

                    new Paragraph({ text: "CC:", spacing: { before: 400, after: 200 }, underline: { type: "single" } }),
                    new Paragraph({ text: "1. Training & Enterprise Specialist, PMU, SPPAP, Bahawalpur." }),
                    new Paragraph({ text: `2. Assistant Director Livestock, DMU ${districtName}.` }),
                    new Paragraph({ text: "3. KM/M&E Specialist, PMU, SPPAP, Bahawalpur." }),
                    new Paragraph({ text: "4. Finance & Accounts' Manager, PMU, SPPAP, Bahawalpur." }),
                    new Paragraph({ text: "5. Master copy." }),
                ],
            }],
        });

        const blob = await Packer.toBlob(doc);
        const fileName = `Approval_Letter_${records[0].centre_code}_${format(new Date(), 'yyyy-MM-dd')}.docx`;
        saveAs(blob, fileName);
    } catch (error) {
        console.error("Error generating approval letter:", error);
        // You might want to show a toast message to the user here
        throw error;
    }
};

function createApprovalTable(records: RecordData[], startDate: string, endDate: string): Table {
    const totalPax = records.reduce((sum, record) => sum + (record.submitted || record.proposed_pax || 0), 0);

    const headerRow = new TableRow({
        children: [
            new TableCell({ children: [new Paragraph("Sr. No.")], verticalAlign: VerticalAlign.CENTER, margins: { left: 100, right: 100 } }),
            new TableCell({ children: [new Paragraph("Type of Trade")], verticalAlign: VerticalAlign.CENTER, margins: { left: 100, right: 100 } }),
            new TableCell({ children: [new Paragraph("Pax")], verticalAlign: VerticalAlign.CENTER, margins: { left: 100, right: 100 } }),
            new TableCell({ children: [new Paragraph("Venue of Training")], verticalAlign: VerticalAlign.CENTER, margins: { left: 100, right: 100 } }),
            new TableCell({ children: [new Paragraph("UC")], verticalAlign: VerticalAlign.CENTER, margins: { left: 100, right: 100 } }),
            new TableCell({ children: [new Paragraph("Start Date")], verticalAlign: VerticalAlign.CENTER, margins: { left: 100, right: 100 } }),
            new TableCell({ children: [new Paragraph("End Date")], verticalAlign: VerticalAlign.CENTER, margins: { left: 100, right: 100 } }),
            new TableCell({ children: [new Paragraph("District")], verticalAlign: VerticalAlign.CENTER, margins: { left: 100, right: 100 } }),
        ],
        tableHeader: true,
    });

    const dataRows = records.map((rec, index) => new TableRow({
        children: [
            new TableCell({ children: [new Paragraph(String(index + 1))] }),
            new TableCell({ children: [new Paragraph(`${rec.trade_name}\n${rec.centre_code}`)] }),
            new TableCell({ children: [new Paragraph(String(rec.submitted || rec.proposed_pax || 0))] }),
            new TableCell({ children: [new Paragraph(rec.centre_venue_location)] }),
            new TableCell({ children: [new Paragraph(rec.union_council)] }),
            new TableCell({ children: [new Paragraph(startDate)] }),
            new TableCell({ children: [new Paragraph(endDate)] }),
            new TableCell({ children: [new Paragraph(rec.district)] }),
        ],
    }));

    const totalRow = new TableRow({
        children: [
            new TableCell({ children: [new Paragraph({})], columnSpan: 1 }),
            new TableCell({ children: [new Paragraph({ text: "Total", bold: true, alignment: AlignmentType.RIGHT })] }),
            new TableCell({ children: [new Paragraph({ text: String(totalPax), bold: true })] }),
            new TableCell({ children: [new Paragraph({})], columnSpan: 5 }),
        ]
    });

    return new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [headerRow, ...dataRows, totalRow],
    });
}
