

import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { districtSortOrder } from './constants';
import { RecordData, PhaseSummary, DistrictTargets, RevolvingFundData } from './firebase/firestore';
import { getRecordStatus } from './utils';


interface jsPDFWithAutoTable extends jsPDF {
    autoTable: (options: any) => jsPDF;
}

export const generatePMUReport = (allRecords: RecordData[], districtTargets: DistrictTargets) => {
    const today = new Date();
    const dateStr = `${String(today.getDate()).padStart(2, '0')}-${String(today.getMonth() + 1).padStart(2, '0')}-${today.getFullYear()}`;
    const wb = XLSX.utils.book_new();

    // --- PMU Report Sheet ---
    const generatePMUSheet = () => {
        const title = `VTO Progress-FY 2025-26 as ${dateStr} North & South Regions`;
        
        const districtData: { [key: string]: any } = {};
        districtSortOrder.forEach(districtName => {
            const targets = districtTargets[districtName] || { men: 300, women: 300 }; // Fallback targets
            districtData[districtName] = {
                district: districtName,
                fy_target: targets.men + targets.women,
                target_male: targets.men,
                target_female: targets.women,
                pass_out_male: 0,
                pass_out_female: 0,
                ongoing_events: 0,
                ongoing_male: 0,
                ongoing_female: 0,
                submitted_events: 0,
                submitted_male: 0,
                submitted_female: 0,
            };
        });

        allRecords.forEach(row => {
            const districtName = row.district;
            if (!districtData[districtName]) return;

            const status = getRecordStatus(row);
            const isMale = (row.gender || '').toLowerCase() === 'male';
            
            switch(status) {
                case 'Passed Out':
                    const passedOutPax = (row.enrolled || 0) - (row.drop_out || 0);
                    if (isMale) districtData[districtName].pass_out_male += passedOutPax;
                    else districtData[districtName].pass_out_female += passedOutPax;
                    break;
                case 'Ongoing':
                    districtData[districtName].ongoing_events += 1;
                    if (isMale) districtData[districtName].ongoing_male += row.ongoing || 0;
                    else districtData[districtName].ongoing_female += row.ongoing || 0;
                    break;
                case 'Submitted':
                     districtData[districtName].submitted_events += 1;
                    if (isMale) districtData[districtName].submitted_male += row.submitted || 0;
                    else districtData[districtName].submitted_female += row.submitted || 0;
                    break;
            }
        });

        const reportBody = Object.values(districtData).map((d, index) => {
            const pass_out_total = d.pass_out_male + d.pass_out_female;
            const ongoing_total = d.ongoing_male + d.ongoing_female;
            const submitted_total = d.submitted_male + d.submitted_female;
            const overall_achieved = pass_out_total + ongoing_total + submitted_total;
            const remaining = d.fy_target - overall_achieved;

            return [
                index + 1, d.district, d.fy_target, d.target_male, d.target_female,
                d.pass_out_male, d.pass_out_female, pass_out_total,
                d.ongoing_events, d.ongoing_male, d.ongoing_female, ongoing_total,
                d.submitted_events, d.submitted_male, d.submitted_female, submitted_total,
                overall_achieved,
                remaining
            ];
        });

        const grandTotal = reportBody.reduce((acc, row) => {
            for (let i = 2; i < row.length; i++) {
                acc[i] = (acc[i] || 0) + (row[i] as number || 0);
            }
            return acc;
        }, new Array(18).fill(0));
        
        const footerRow = ["", "Grand Total", ...grandTotal.slice(2)];

        const header1 = ["Sr. #", "District Name", "FY 2025-26", "New Target Ratio", null, "Pass out Pax", null, null, "Ongoing Events", "Ongoing Pax", null, null, "Submitted Events", "Submitted Pax", null, null, "Overall Achieved", "Remaining"];
        const header2 = [null, null, null, "Male", "Female", "Male", "Female", "Total", null, "Male", "Female", "Total", null, "Male", "Female", "Total", null, null];
        
        const finalData = [[title], [], header1, header2, ...reportBody, footerRow];
        const ws = XLSX.utils.aoa_to_sheet(finalData);
        
        const merges = [
            { s: { r: 0, c: 0 }, e: { r: 0, c: 17 } },
            { s: { r: 2, c: 0 }, e: { r: 3, c: 0 } }, { s: { r: 2, c: 1 }, e: { r: 3, c: 1 } },
            { s: { r: 2, c: 2 }, e: { r: 3, c: 2 } }, { s: { r: 2, c: 8 }, e: { r: 3, c: 8 } },
            { s: { r: 2, c: 12 }, e: { r: 3, c: 12 } }, { s: { r: 2, c: 16 }, e: { r: 3, c: 16 } },
            { s: { r: 2, c: 17 }, e: { r: 3, c: 17 } },
            { s: { r: 2, c: 3 }, e: { r: 2, c: 4 } }, { s: { r: 2, c: 5 }, e: { r: 2, c: 7 } },
            { s: { r: 2, c: 9 }, e: { r: 2, c: 11 } }, { s: { r: 2, c: 13 }, e: { r: 2, c: 15 } },
        ];
        ws['!merges'] = merges;
        
        const boldStyle = { font: { bold: true } };
        const centerStyle = { alignment: { horizontal: 'center', vertical: 'center' } };
        const centerBoldStyle = { ...centerStyle, ...boldStyle };

        ws['A1'].s = { ...centerBoldStyle, font: { ...centerBoldStyle.font, sz: 14 } };

        for(let r=2; r<=3; r++) {
          for(let c=0; c<=17; c++) {
            const cellRef = XLSX.utils.encode_cell({r,c});
            if (ws[cellRef]) ws[cellRef].s = centerBoldStyle;
          }
        }
        
        const totalRowIndex = finalData.length - 1;
        for(let c=0; c<=17; c++) {
            const cellRef = XLSX.utils.encode_cell({r: totalRowIndex, c});
            if(ws[cellRef]) ws[cellRef].s = boldStyle;
        }

        XLSX.utils.book_append_sheet(wb, ws, "PMU Report");
    };

    generatePMUSheet();
    
    const fileName = `PMU_Report_${dateStr}.xlsx`;
    XLSX.writeFile(wb, fileName);
};

export const generateRFReport = (revolvingFundData: RevolvingFundData[], format: 'xlsx' | 'pdf' = 'xlsx') => {
    const today = new Date();
    const dateStr = `${String(today.getDate()).padStart(2, '0')}-${String(today.getMonth() + 1).padStart(2, '0')}-${today.getFullYear()}`;
    
    const title = `CA & ERF - IFL Disbursement Summary including IRM Pass-Out`;
    const subtitle = `From: July 2024 to June 2025`;

    const reportBody = revolvingFundData
        .sort((a,b) => districtSortOrder.indexOf(a.district) - districtSortOrder.indexOf(b.district))
        .map((d, index) => {
            const grandTotalNo = (d.agri_no || 0) + (d.livestock_no || 0) + (d.enterprise_no || 0) + (d.passout_no || 0);
            const grandTotalAmount = (d.agri_amount || 0) + (d.livestock_amount || 0) + (d.enterprise_amount || 0) + (d.passout_amount || 0);
            return {
                sr: index + 1,
                district: d.district,
                target_no: d.target_no,
                target_amount: d.target_amount,
                agri_no: d.agri_no,
                agri_amount: d.agri_amount,
                livestock_no: d.livestock_no,
                livestock_amount: d.livestock_amount,
                enterprise_no: d.enterprise_no,
                enterprise_amount: d.enterprise_amount,
                passout_no: d.passout_no,
                passout_amount: d.passout_amount,
                grand_total_no: grandTotalNo,
                grand_total_amount: grandTotalAmount,
            };
        });
        
    const grandTotal = reportBody.reduce((acc, row) => {
        acc.target_no += row.target_no;
        acc.target_amount += row.target_amount;
        acc.agri_no += row.agri_no;
        acc.agri_amount += row.agri_amount;
        acc.livestock_no += row.livestock_no;
        acc.livestock_amount += row.livestock_amount;
        acc.enterprise_no += row.enterprise_no;
        acc.enterprise_amount += row.enterprise_amount;
        acc.passout_no += row.passout_no;
        acc.passout_amount += row.passout_amount;
        acc.grand_total_no += row.grand_total_no;
        acc.grand_total_amount += row.grand_total_amount;
        return acc;
    }, { target_no: 0, target_amount: 0, agri_no: 0, agri_amount: 0, livestock_no: 0, livestock_amount: 0, enterprise_no: 0, enterprise_amount: 0, passout_no: 0, passout_amount: 0, grand_total_no: 0, grand_total_amount: 0 });
    
    const footerRowValues = ["", "Grand Total", grandTotal.target_no, grandTotal.target_amount, grandTotal.agri_no, grandTotal.agri_amount, grandTotal.livestock_no, grandTotal.livestock_amount, grandTotal.enterprise_no, grandTotal.enterprise_amount, grandTotal.passout_no, grandTotal.passout_amount, grandTotal.grand_total_no, grandTotal.grand_total_amount];
    
    if (format === 'pdf') {
        const doc = new jsPDF('landscape') as jsPDFWithAutoTable;
        doc.text(title, doc.internal.pageSize.getWidth() / 2, 15, { align: 'center' });
        doc.text(subtitle, doc.internal.pageSize.getWidth() / 2, 22, { align: 'center' });

        doc.autoTable({
            startY: 30,
            head: [
                [
                    { content: 'Sr #', rowSpan: 3 },
                    { content: 'District', rowSpan: 3 },
                    { content: 'Target', colSpan: 2 },
                    { content: 'Disbursement', colSpan: 6 },
                    { content: 'Total IRM Pass-out', colSpan: 2 },
                    { content: 'Grand Total Disbursement', colSpan: 2 },
                ],
                [
                    { content: 'No(s)', rowSpan: 2 }, { content: 'Amount (PKR)', rowSpan: 2 },
                    { content: 'Agriculture', colSpan: 2 }, { content: 'Livestock', colSpan: 2 }, { content: 'Enterprises', colSpan: 2 },
                    { content: 'No(s)', rowSpan: 2 }, { content: 'Amount (PKR)', rowSpan: 2 },
                    { content: 'No(s)', rowSpan: 2 }, { content: 'Amount (PKR)', rowSpan: 2 },
                ],
                [ 'No(s)', 'Amount', 'No(s)', 'Amount', 'No(s)', 'Amount' ]
            ],
            body: reportBody.map(d => [
                d.sr, d.district, d.target_no.toLocaleString(), d.target_amount.toLocaleString(),
                d.agri_no.toLocaleString(), d.agri_amount.toLocaleString(), d.livestock_no.toLocaleString(), d.livestock_amount.toLocaleString(),
                d.enterprise_no.toLocaleString(), d.enterprise_amount.toLocaleString(), d.passout_no.toLocaleString(), d.passout_amount.toLocaleString(),
                d.grand_total_no.toLocaleString(), d.grand_total_amount.toLocaleString()
            ]),
            foot: [footerRowValues.map(v => typeof v === 'number' ? v.toLocaleString() : v)],
            headStyles: { fillColor: [22, 160, 133], textColor: 255, fontStyle: 'bold', halign: 'center', valign: 'middle' },
            footStyles: { fontStyle: 'bold', halign: 'center' },
            didParseCell: function(data) {
                if (data.row.section === 'foot') {
                    if (data.column.index === 1) data.cell.styles.halign = 'right';
                }
            }
        });
        doc.save(`Revolving_Fund_Report_${dateStr}.pdf`);
    } else {
        const wb = XLSX.utils.book_new();
        const header1 = ["Sr #", "District", "Target", null, "Disbursement", null, null, null, null, null, "Total IRM Pass-out", null, "Grand Total Disbursement", null];
        const header2 = [null, null, "No(s)", "Amount (PKR)", "Agriculture", null, "Livestock", null, "Enterprises", null, "No(s)", "Amount (PKR)", "No(s)", "Amount (PKR)"];
        const header3 = [null, null, null, null, "No(s)", "Amount", "No(s)", "Amount", "No(s)", "Amount", null, null, null, null];
        const bodyForSheet = reportBody.map(d => [ d.sr, d.district, d.target_no, d.target_amount, d.agri_no, d.agri_amount, d.livestock_no, d.livestock_amount, d.enterprise_no, d.enterprise_amount, d.passout_no, d.passout_amount, d.grand_total_no, d.grand_total_amount ]);

        const finalData = [[title], [subtitle], header1, header2, header3, ...bodyForSheet, footerRowValues];
        const ws = XLSX.utils.aoa_to_sheet(finalData, { cellStyles: true });

        ws['!merges'] = [
            { s: { r: 0, c: 0 }, e: { r: 0, c: 13 } },
            { s: { r: 1, c: 0 }, e: { r: 1, c: 13 } },
            { s: { r: 2, c: 0 }, e: { r: 4, c: 0 } }, { s: { r: 2, c: 1 }, e: { r: 4, c: 1 } },
            { s: { r: 2, c: 2 }, e: { r: 2, c: 3 } }, { s: { r: 2, c: 4 }, e: { r: 2, c: 9 } },
            { s: { r: 2, c: 10 }, e: { r: 2, c: 11 } }, { s: { r: 2, c: 12 }, e: { r: 2, c: 13 } },
            { s: { r: 3, c: 2 }, e: { r: 4, c: 2 } }, { s: { r: 3, c: 3 }, e: { r: 4, c: 3 } },
            { s: { r: 3, c: 4 }, e: { r: 3, c: 5 } }, { s: { r: 3, c: 6 }, e: { r: 3, c: 7 } },
            { s: { r: 3, c: 8 }, e: { r: 3, c: 9 } }, { s: { r: 3, c: 10 }, e: { r: 4, c: 10 } },
            { s: { r: 3, c: 11 }, e: { r: 4, c: 11 } }, { s: { r: 3, c: 12 }, e: { r: 4, c: 12 } },
            { s: { r: 3, c: 13 }, e: { r: 4, c: 13 } },
        ];
        
        const boldStyle = { font: { bold: true } };
        const centerStyle = { alignment: { horizontal: 'center', vertical: 'center' } };
        const centerBoldStyle = { ...centerStyle, ...boldStyle };

        ws['A1'].s = { ...centerBoldStyle, font: { sz: 14 } };
        ws['A2'].s = { ...centerBoldStyle, font: { sz: 12 } };

        for (let r = 2; r <= 4; r++) {
            for (let c = 0; c <= 13; c++) {
                const cellRef = XLSX.utils.encode_cell({ r, c });
                if (ws[cellRef]) ws[cellRef].s = centerBoldStyle;
            }
        }
        
        const totalRowIndex = finalData.length - 1;
        for (let c = 0; c <= 13; c++) {
            const cellRef = XLSX.utils.encode_cell({ r: totalRowIndex, c });
            if (ws[cellRef]) ws[cellRef].s = boldStyle;
        }

        const numberFormat = '#,##0';
        for(let r = 5; r <= totalRowIndex; r++) {
            for(let c = 2; c <= 13; c++) {
                const cellRef = XLSX.utils.encode_cell({ r, c });
                if (ws[cellRef]) {
                   if (ws[cellRef].s) ws[cellRef].s.numFmt = numberFormat;
                   else ws[cellRef].s = { numFmt: numberFormat };
                }
            }
        }

        XLSX.utils.book_append_sheet(wb, ws, "Revolving Fund Report");
        const fileName = `Revolving_Fund_Report_${dateStr}.xlsx`;
        XLSX.writeFile(wb, fileName);
    }
};


const generateSimplePhaseReport = (phaseName: string, phaseData: PhaseSummary[], format: 'xlsx' | 'pdf', wb?: XLSX.WorkBook) => {
    const reportData = phaseData
        .filter(d => d.phase === phaseName)
        .sort((a,b) => districtSortOrder.indexOf(a.district) - districtSortOrder.indexOf(b.district))
        .map((d, index) => ({
            "Sr.No": index + 1,
            "District": d.district,
            "Female": d.women,
            "Male": d.men,
            "Grand Total": d.men + d.women,
        }));

    if (reportData.length === 0) {
        console.warn(`No data found for ${phaseName} to generate report.`);
        return wb;
    }

    const footer = reportData.reduce((acc, curr) => {
        acc.Female += curr.Female;
        acc.Male += curr.Male;
        acc["Grand Total"] += curr["Grand Total"];
        return acc;
    }, { Female: 0, Male: 0, "Grand Total": 0 });
    
    const footerRow = ["", "Grand Total", footer.Female, footer.Male, footer["Grand Total"]];
    const headers = [["Sr.No", "District", "Female", "Male", "Grand Total"]];
    const body = reportData.map(d => [d["Sr.No"], d.District, d.Female, d.Male, d["Grand Total"]]);
    
    const today = new Date();
    const dateStr = `${String(today.getDate()).padStart(2, '0')}-${String(today.getMonth() + 1).padStart(2, '0')}-${today.getFullYear()}`;
    const title = `${phaseName.replace('-', ' ')} Summary (as of ${dateStr})`;
    const fileName = `${phaseName}_Summary_${dateStr}`;
    const sheetName = `${phaseName}_Summary`;

    if (format === 'pdf') {
        const doc = new jsPDF() as jsPDFWithAutoTable;
        doc.text(title, 14, 15);
        doc.autoTable({
            head: headers,
            body: body.concat([footerRow]),
            startY: 20,
            headStyles: { fillColor: [22, 160, 133], textColor: 255, fontStyle: 'bold' },
            footStyles: { fontStyle: 'bold' },
        });
        doc.save(`${fileName}.pdf`);
    } else { // xlsx
        const ws = XLSX.utils.aoa_to_sheet([[title]]);
        XLSX.utils.sheet_add_aoa(ws, headers, { origin: "A3" });
        XLSX.utils.sheet_add_aoa(ws, body, { origin: "A4" });
        XLSX.utils.sheet_add_aoa(ws, [footerRow], { origin: -1 });

        ws['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 4 } }];
        ws['A1'].s = { font: { bold: true, sz: 14 }, alignment: { horizontal: 'center' } };

        const boldStyle = { font: { bold: true } };
        const totalRowIndex = body.length + 3; 
        for(let C = 0; C < headers[0].length; C++) {
             const headerCell = XLSX.utils.encode_cell({r: 2, c: C});
             if(ws[headerCell]) ws[headerCell].s = boldStyle;
             const totalCell = XLSX.utils.encode_cell({r: totalRowIndex, c: C});
             if(ws[totalCell]) ws[totalCell].s = boldStyle;
        }

        if (wb) {
            XLSX.utils.book_append_sheet(wb, ws, sheetName);
            return wb;
        } else {
            const newWb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(newWb, ws, sheetName);
            XLSX.writeFile(newWb, `${fileName}.xlsx`);
        }
    }
};

const generateCumulativePhasesReport = (phaseSummaries: PhaseSummary[], format: 'xlsx' | 'pdf' = 'xlsx', wb?: XLSX.WorkBook) => {
    const cumulativeData: { [key: string]: { district: string; men: number; women: number } } = {};

    phaseSummaries.forEach(item => {
        if (!cumulativeData[item.district]) {
            cumulativeData[item.district] = { district: item.district, men: 0, women: 0 };
        }
        cumulativeData[item.district].men += item.men;
        cumulativeData[item.district].women += item.women;
    });

    const reportData = Object.values(cumulativeData)
        .sort((a, b) => districtSortOrder.indexOf(a.district) - districtSortOrder.indexOf(b.district))
        .map((d, index) => ({
            "Sr.No": index + 1,
            "District": d.district,
            "Female": d.women,
            "Male": d.men,
            "Grand Total": d.men + d.women,
        }));
    
    const footer = reportData.reduce((acc, curr) => {
        acc.Female += curr.Female;
        acc.Male += curr.Male;
        acc["Grand Total"] += curr["Grand Total"];
        return acc;
    }, { Female: 0, Male: 0, "Grand Total": 0 });

    const footerRow = ["", "Grand Total", footer.Female, footer.Male, footer["Grand Total"]];
    const headers = [["Sr.No", "District", "Female", "Male", "Grand Total"]];
    const body = reportData.map(d => [d["Sr.No"], d.District, d.Female, d.Male, d["Grand Total"]]);
    
    const today = new Date();
    const dateStr = `${String(today.getDate()).padStart(2, '0')}-${String(today.getMonth() + 1).padStart(2, '0')}-${today.getFullYear()}`;
    const title = `Cumulative All Phases Summary as of ${dateStr}`;
    const fileName = `Cumulative_Phases_Summary_${dateStr}`;

    if (format === 'pdf') {
        const doc = new jsPDF() as jsPDFWithAutoTable;
        doc.text(title, 14, 15);
        doc.autoTable({
            head: headers,
            body: body.concat([footerRow]),
            startY: 20,
            headStyles: { fillColor: [22, 160, 133], textColor: 255, fontStyle: 'bold' },
            footStyles: { fontStyle: 'bold' },
        });
        doc.save(`${fileName}.pdf`);
    } else { // xlsx
        const ws = XLSX.utils.aoa_to_sheet([[title]]);
        XLSX.utils.sheet_add_aoa(ws, headers, { origin: "A3" });
        XLSX.utils.sheet_add_aoa(ws, body, { origin: "A4" });
        XLSX.utils.sheet_add_aoa(ws, [footerRow], { origin: -1 });

        ws['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 4 } }];
        ws['A1'].s = { font: { bold: true, sz: 14 }, alignment: { horizontal: 'center' } };

        const boldStyle = { font: { bold: true } };
        const totalRowIndex = body.length + 3;
        for (let C = 0; C < headers[0].length; C++) {
            const headerCell = XLSX.utils.encode_cell({ r: 2, c: C });
            if (ws[headerCell]) ws[headerCell].s = boldStyle;
            const totalCell = XLSX.utils.encode_cell({ r: totalRowIndex, c: C });
            if (ws[totalCell]) ws[totalCell].s = boldStyle;
        }
        if (wb) {
            XLSX.utils.book_append_sheet(wb, ws, "Cumulative Summary");
            return wb;
        } else {
            const newWb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(newWb, ws, "Cumulative Summary");
            XLSX.writeFile(newWb, `${fileName}.xlsx`);
        }
    }
}


const generateAllPhasesReport = (phaseSummaries: PhaseSummary[]) => {
    let wb = XLSX.utils.book_new();
    wb = generateSimplePhaseReport('Phase-1', phaseSummaries, 'xlsx', wb);
    wb = generateSimplePhaseReport('Phase-2', phaseSummaries, 'xlsx', wb);
    wb = generateSimplePhaseReport('Phase-3', phaseSummaries, 'xlsx', wb);
    wb = generateSimplePhaseReport('Phase-4-23-24', phaseSummaries, 'xlsx', wb);
    wb = generateSimplePhaseReport('Phase-4-24-25', phaseSummaries, 'xlsx', wb);
    generateCumulativePhasesReport(phaseSummaries, 'xlsx', wb);
    
    const today = new Date();
    const dateStr = `${String(today.getDate()).padStart(2, '0')}-${String(today.getMonth() + 1).padStart(2, '0')}-${today.getFullYear()}`;
    const fileName = `All_Phases_Summary_${dateStr}.xlsx`;
    XLSX.writeFile(wb, fileName);
};


export const summaryReportGenerator = (phaseSummaries: PhaseSummary[], format: 'xlsx' | 'pdf' = 'xlsx', reportType?: string) => {
    if (reportType === 'Consolidated') {
        return generateCumulativePhasesReport(phaseSummaries, format);
    }
    
    if (reportType === 'AllPhasesInOne') {
        return generateAllPhasesReport(phaseSummaries);
    }
    
    if (reportType?.startsWith('Phase-')) {
        return generateSimplePhaseReport(reportType, phaseSummaries, format);
    }
};


