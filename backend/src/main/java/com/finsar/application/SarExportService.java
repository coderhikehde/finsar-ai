package com.finsar.application;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.finsar.api.dto.SarExportDtos.ReportingEntity;
import com.finsar.api.dto.SarExportDtos.SarExportCore;
import com.finsar.api.dto.SarExportDtos.SarExportDto;
import com.finsar.api.dto.SarExportDtos.Subject;
import com.finsar.api.dto.SarExportDtos.TransactionDetails;
import com.finsar.domain.Account;
import com.finsar.domain.SARReport;
import com.finsar.infrastructure.persistence.AccountRepository;
import com.finsar.infrastructure.persistence.SARReportRepository;
import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.text.NumberFormat;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;

@Service
public class SarExportService {

    private static final ReportingEntity REPORTING_ENTITY = new ReportingEntity(
            "FinSAR AI Demo Bank",
            "AML Compliance Division, Mumbai, Maharashtra, India",
            "Principal Officer - FIU-IND Reporting",
            "FIU-IND/DEMO/2026/091"
    );

    private final SARReportRepository sarReportRepository;
    private final AccountRepository accountRepository;
    private final ObjectMapper objectMapper;

    public SarExportService(SARReportRepository sarReportRepository,
                            AccountRepository accountRepository,
                            ObjectMapper objectMapper) {
        this.sarReportRepository = sarReportRepository;
        this.accountRepository = accountRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public SarExportDto exportJson(Long sarId) {
        return build(sarId);
    }

    @Transactional(readOnly = true)
    public byte[] exportPdf(Long sarId) {
        SarExportDto export = build(sarId);
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        Document document = new Document(PageSize.A4, 42, 42, 48, 42);
        try {
            PdfWriter.getInstance(document, output);
            document.open();

            Font title = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16, Color.BLACK);
            Font subtitle = FontFactory.getFont(FontFactory.HELVETICA, 9, Color.DARK_GRAY);
            Font section = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, new Color(15, 23, 42));
            Font body = FontFactory.getFont(FontFactory.HELVETICA, 9, Color.BLACK);
            Font small = FontFactory.getFont(FontFactory.HELVETICA, 7, Color.GRAY);

            Paragraph header = new Paragraph("FINANCIAL INTELLIGENCE UNIT - INDIA (FIU-IND)", subtitle);
            header.setAlignment(Element.ALIGN_CENTER);
            document.add(header);
            Paragraph reportTitle = new Paragraph("SUSPICIOUS ACTIVITY REPORT (SAR)", title);
            reportTitle.setAlignment(Element.ALIGN_CENTER);
            document.add(reportTitle);
            Paragraph referenceLine = new Paragraph(
                    "Report: " + export.reportReference() + "    |    Generated: " + export.generatedAt(), subtitle);
            referenceLine.setAlignment(Element.ALIGN_CENTER);
            document.add(referenceLine);
            Paragraph hash = new Paragraph("Document SHA-256: " + export.documentHash(), small);
            hash.setAlignment(Element.ALIGN_CENTER);
            hash.setSpacingAfter(14);
            document.add(hash);

            addSection(document, "1. REPORTING ENTITY", section);
            addKeyValue(document, "Name", export.reportingEntity().name(), body);
            addKeyValue(document, "Address", export.reportingEntity().address(), body);
            addKeyValue(document, "Principal Officer", export.reportingEntity().principalOfficer(), body);
            addKeyValue(document, "Regulatory ID", export.reportingEntity().regulatoryId(), body);

            addSection(document, "2. SUBJECT DETAILS", section);
            addKeyValue(document, "Account", "#" + export.subject().accountNumber(), body);
            addKeyValue(document, "Holder", export.subject().holderName(), body);
            addKeyValue(document, "Occupation", export.subject().occupation(), body);
            addKeyValue(document, "Declared monthly income", money(export.subject().declaredMonthlyIncome()), body);
            addKeyValue(document, "Current balance", money(export.subject().currentBalance()), body);
            addKeyValue(document, "Account risk status", export.subject().riskStatus(), body);

            addSection(document, "3. TYPOLOGY AND RISK", section);
            addKeyValue(document, "Typology", export.typology(), body);
            addKeyValue(document, "Risk score", export.riskScore() + " / 100", body);

            addSection(document, "4. TRANSACTION DETAILS", section);
            PdfPTable table = new PdfPTable(new float[]{1.35f, 2.65f});
            table.setWidthPercentage(100);
            addTableRow(table, "Actual inflow", money(export.transactionDetails().actualInflow()), body);
            addTableRow(table, "Actual outflow", money(export.transactionDetails().actualOutflow()), body);
            addTableRow(table, "Income multiple", export.transactionDetails().incomeMultiple() + "x", body);
            addTableRow(table, "Structured credits", String.valueOf(export.transactionDetails().structuredCredits()), body);
            addTableRow(table, "Time to outflow", export.transactionDetails().retentionMinutes() + " minutes", body);
            addTableRow(table, "Retained", export.transactionDetails().retentionPercent() + "%", body);
            addTableRow(table, "Monitoring window", export.transactionDetails().windowMinutes() + " minutes", body);
            document.add(table);
            Paragraph audited = new Paragraph(export.transactionDetails().auditedSummary(), body);
            audited.setSpacingBefore(6);
            document.add(audited);

            addSection(document, "5. GROUNDS OF SUSPICION", section);
            document.add(new Paragraph(export.groundsOfSuspicion(), body));

            addSection(document, "6. REGULATORY REFERENCES", section);
            for (String reference : export.regulatoryReferences()) {
                document.add(new Paragraph("• " + reference, body));
            }

            addSection(document, "7. NARRATIVE", section);
            document.add(new Paragraph(export.narrative(), body));

            addSection(document, "8. ANALYST SIGN-OFF", section);
            document.add(new Paragraph(export.analystSignOff(), body));
            Paragraph signature = new Paragraph("\n\nAuthorised Signatory: ______________________________", body);
            document.add(signature);

            document.close();
            return output.toByteArray();
        } catch (DocumentException exception) {
            throw new IllegalStateException("Unable to generate SAR PDF", exception);
        } finally {
            if (document.isOpen()) {
                document.close();
            }
        }
    }

    private SarExportDto build(Long sarId) {
        SARReport sar = sarReportRepository.findById(sarId)
                .orElseThrow(() -> new IllegalArgumentException("SAR not found: " + sarId));
        Account account = accountRepository.findById(sar.getAccountId())
                .orElseThrow(() -> new IllegalArgumentException("Account not found for SAR: " + sar.getAccountNumber()));

        Subject subject = new Subject(
                account.getId(),
                account.getAccountNumber(),
                account.getHolderName(),
                account.getOccupation(),
                account.getDeclaredMonthlyIncome(),
                account.getCurrentBalance(),
                account.getRiskStatus().name()
        );
        TransactionDetails transactionDetails = new TransactionDetails(
                sar.getActualInflow(),
                sar.getActualOutflow(),
                sar.getIncomeMultiple(),
                sar.getStructuredCount(),
                sar.getRetentionMinutes(),
                sar.getRetentionPercent(),
                sar.getWindowMinutes(),
                sar.getSqlEvidenceSummary()
        );
        String grounds = "Typology " + sar.getTypology().name() + " with a risk score of "
                + sar.getRiskScore() + "/100. " + sar.getSqlEvidenceSummary();
        String analystSignOff = "Prepared by FinSAR AI autonomous agent; reviewed by the Principal Officer. "
                + "Status: " + sar.getStatus().name() + ".";
        List<String> references = List.of(sar.getCitedRbiClause());

        SarExportCore core = new SarExportCore(
                sar.getReferenceNumber(),
                REPORTING_ENTITY,
                subject,
                sar.getTypology().name(),
                sar.getRiskScore(),
                transactionDetails,
                references,
                grounds,
                sar.getNarrativeReport(),
                analystSignOff
        );
        String canonicalJson = toJson(core);
        return new SarExportDto(
                core.reportReference(),
                LocalDateTime.now().format(DateTimeFormatter.ISO_LOCAL_DATE_TIME),
                sha256(canonicalJson),
                core.reportingEntity(),
                core.subject(),
                core.typology(),
                core.riskScore(),
                core.transactionDetails(),
                core.regulatoryReferences(),
                core.groundsOfSuspicion(),
                core.narrative(),
                core.analystSignOff()
        );
    }

    private void addSection(Document document, String title, Font font) throws DocumentException {
        Paragraph paragraph = new Paragraph(title, font);
        paragraph.setSpacingBefore(10);
        paragraph.setSpacingAfter(4);
        document.add(paragraph);
    }

    private void addKeyValue(Document document, String key, String value, Font font) throws DocumentException {
        document.add(new Paragraph(key + ": " + value, font));
    }

    private void addTableRow(PdfPTable table, String key, String value, Font font) {
        PdfPCell keyCell = new PdfPCell(new Phrase(key, font));
        keyCell.setBackgroundColor(new Color(241, 245, 249));
        keyCell.setPadding(5);
        table.addCell(keyCell);
        PdfPCell valueCell = new PdfPCell(new Phrase(value, font));
        valueCell.setPadding(5);
        table.addCell(valueCell);
    }

    private String money(BigDecimal amount) {
        NumberFormat format = NumberFormat.getCurrencyInstance(Locale.forLanguageTag("en-IN"));
        format.setMaximumFractionDigits(2);
        return format.format(amount).replace("₹", "INR ").replace("Rs.", "INR ").trim();
    }

    private String toJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Unable to canonicalize SAR export", exception);
        }
    }

    private String sha256(String value) {
        try {
            return HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8))
            );
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is unavailable", exception);
        }
    }
}
