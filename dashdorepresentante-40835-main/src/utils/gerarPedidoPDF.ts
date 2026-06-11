import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import html2canvas from "html2canvas";
import grupoAlperLogoBranco from "@/assets/grupo-alper-logo-branco.png";



export interface PedidoPDFItem {
  codigo: string;
  descricao: string;
  unidade: string;
  quantidade: number;
  preco_unitario: number;
  subtotal: number;
  cubagem_item: number;
}

export interface PedidoPDFData {
  numero: string;
  data_emissao: Date;
  cliente: {
    razao_social: string;
    nome_fantasia?: string;
    cnpj?: string;
    endereco?: string;
    cidade?: string;
    estado?: string;
    cep?: string;
  };
  vendedor_nome: string;
  itens: PedidoPDFItem[];
  total: number;
  cubagem_total: number;
  desconto?: number;
}

const fmtMoney = (v: number) =>
  v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const fmtDataHora = (d: Date) =>
  d.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

export type PedidoPDFModo = "completo" | "logistica";

// ============================================================
//  ROMANEIO LOGÍSTICA (mantido — vetorial sóbrio)
// ============================================================
const gerarRomaneioLogistica = (pedido: PedidoPDFData) => {
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 12;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(30, 58, 138);
  doc.text("GRUPO ALPER DIRECT", margin, margin + 4);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text("Romaneio de Carga — Logística", margin, margin + 9);

  doc.setFontSize(8.5);
  doc.setTextColor(0, 0, 0);
  const rightX = pageW - margin;
  doc.text("Página: 1/1", rightX, margin + 1, { align: "right" });
  doc.setFont("helvetica", "bold");
  doc.text(`Nº Pedido: ${pedido.numero}`, rightX, margin + 5.5, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 116, 139);
  doc.text(`Emissão: ${fmtDataHora(pedido.data_emissao)}`, rightX, margin + 10, { align: "right" });

  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.2);
  doc.line(margin, margin + 13, pageW - margin, margin + 13);

  let y = margin + 19;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(30, 58, 138);
  doc.text("DADOS DO CLIENTE", margin, y);
  y += 5;

  doc.setTextColor(0, 0, 0);
  doc.setFontSize(8.5);
  const c = pedido.cliente;
  const colW = (pageW - margin * 2) / 2;
  const leftLines: string[] = [`Razão Social: ${c.razao_social}`];
  if (c.nome_fantasia) leftLines.push(`Nome Fantasia: ${c.nome_fantasia}`);
  if (c.cnpj) leftLines.push(`CNPJ/CPF: ${c.cnpj}`);
  const rightLines: string[] = [];
  if (c.endereco) rightLines.push(`Endereço: ${c.endereco}`);
  const cidLinha = [c.cidade, c.estado].filter(Boolean).join(" / ");
  if (cidLinha || c.cep) rightLines.push(`${cidLinha}${c.cep ? `   CEP: ${c.cep}` : ""}`);
  rightLines.push(`Vendedor: ${pedido.vendedor_nome}`);

  let yL = y, yR = y;
  doc.setFont("helvetica", "normal");
  leftLines.forEach((l) => { doc.text(l, margin, yL); yL += 4.2; });
  rightLines.forEach((l) => { doc.text(l, margin + colW, yR); yR += 4.2; });
  y = Math.max(yL, yR) + 3;

  doc.setDrawColor(203, 213, 225);
  doc.line(margin, y, pageW - margin, y);
  y += 4;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [["Código", "Descrição", "Un.", "Qtd.", "Cubagem"]],
    body: pedido.itens.map((it) => [
      it.codigo, it.descricao, it.unidade, String(it.quantidade), `${it.cubagem_item.toFixed(4)} m³`,
    ]),
    theme: "plain",
    styles: { fontSize: 8.5, cellPadding: { top: 2.5, bottom: 2.5, left: 2, right: 2 }, lineColor: [203,213,225], lineWidth: 0 },
    headStyles: { fillColor: [241,245,249], fontStyle: "bold", lineWidth: { bottom: 0.3 }, lineColor: [203,213,225] },
    bodyStyles: { lineWidth: { bottom: 0.1 }, lineColor: [203,213,225] },
    columnStyles: {
      0: { cellWidth: 24 }, 1: { cellWidth: "auto" }, 2: { cellWidth: 16, halign: "center" },
      3: { cellWidth: 20, halign: "center", fontStyle: "bold" }, 4: { cellWidth: 30, halign: "right" },
    },
  });

  const finalY = (doc as any).lastAutoTable?.finalY ?? y + 40;
  let yT = finalY + 8;
  const totalItens = pedido.itens.reduce((acc, it) => acc + it.quantidade, 0);
  const labelX = pageW - margin - 60;
  const valX = pageW - margin;
  doc.setFont("helvetica", "normal"); doc.setFontSize(9);
  doc.setTextColor(100,116,139); doc.text("Total de Itens:", labelX, yT);
  doc.setTextColor(0,0,0); doc.text(String(totalItens), valX, yT, { align: "right" }); yT += 5;
  doc.setTextColor(100,116,139); doc.text("Cubagem Total:", labelX, yT);
  doc.setTextColor(0,0,0); doc.text(`${pedido.cubagem_total.toFixed(4)} m³`, valX, yT, { align: "right" });

  yT += 12;
  doc.setDrawColor(203,213,225); doc.setLineWidth(0.3);
  doc.line(margin, yT, margin + 80, yT);
  doc.line(pageW - margin - 80, yT, pageW - margin, yT);
  doc.setFont("helvetica","normal"); doc.setFontSize(8); doc.setTextColor(100,116,139);
  doc.text("Conferência — Logística", margin, yT + 4);
  doc.text("Recebimento — Motorista", pageW - margin - 80, yT + 4);

  doc.setFont("helvetica","italic"); doc.setFontSize(7.5);
  doc.text("Romaneio operacional — sem valor fiscal. Confirme quantidades e cubagem na coleta.", margin, pageH - 8);

  const slug = (c.nome_fantasia || c.razao_social || "Cliente").replace(/[^a-zA-Z0-9]+/g, "_").slice(0, 30);
  const stamp = pedido.data_emissao.toISOString().slice(0, 10);
  doc.save(`Romaneio_${slug}_${stamp}.pdf`);
};

// ============================================================
//  ORÇAMENTO PREMIUM (HTML → Canvas → PDF)
// ============================================================
const buildPremiumHTML = (pedido: PedidoPDFData, logoB64: string): string => {
  const c = pedido.cliente;
  const totalItens = pedido.itens.reduce((acc, it) => acc + it.quantidade, 0);
  const enderecoFull = [c.endereco, [c.cidade, c.estado].filter(Boolean).join("/"), c.cep ? `CEP ${c.cep}` : ""]
    .filter(Boolean).join(" – ");
  const assinaturaNome = pedido.vendedor_nome
    .split(/\s+/).map((p, i, arr) => i === 0 || i === arr.length - 1 ? p : `${p[0]}.`).join(" ");

  const itensRows = pedido.itens.map((it, idx) => {
    const bg = idx % 2 === 0 ? "#0f1525" : "#131a2e";
    return `
    <tr style="background:${bg};break-inside:avoid;page-break-inside:avoid;">
      <td style="padding:13px 10px;vertical-align:middle;border-bottom:1px solid #1e2a45;">
        <div style="display:flex;align-items:center;gap:10px;">
          <div style="width:36px;height:36px;border-radius:50%;background:linear-gradient(135deg,#c9a227,#8a6a1f);display:flex;align-items:center;justify-content:center;color:#0a0f1c;font-weight:800;font-size:10px;flex-shrink:0;">
            ${escapeHtml(it.codigo.slice(-2))}
          </div>
          <div style="color:#e8ecf5;font-size:10.5px;line-height:1.3;">
            <div style="font-weight:700;">${escapeHtml(it.codigo)}</div>
            <div style="color:#6b7a9a;font-size:9px;">C/${it.unidade || "UN"}</div>
          </div>
        </div>
      </td>
      <td style="padding:13px 10px;color:#dce3f0;font-size:10.5px;vertical-align:middle;border-bottom:1px solid #1e2a45;">${escapeHtml(it.descricao)}</td>
      <td style="padding:13px 10px;color:#dce3f0;font-size:10.5px;text-align:center;vertical-align:middle;border-bottom:1px solid #1e2a45;">${escapeHtml(it.unidade || "UN")}</td>
      <td style="padding:13px 10px;color:#dce3f0;font-size:10.5px;text-align:center;vertical-align:middle;font-weight:600;border-bottom:1px solid #1e2a45;">${it.quantidade}</td>
      <td style="padding:13px 10px;color:#dce3f0;font-size:10.5px;text-align:right;vertical-align:middle;border-bottom:1px solid #1e2a45;">${it.cubagem_item.toFixed(4)} m³</td>
      <td style="padding:13px 10px;color:#dce3f0;font-size:10.5px;text-align:right;vertical-align:middle;border-bottom:1px solid #1e2a45;">${fmtMoney(it.preco_unitario)}</td>
      <td style="padding:13px 10px;color:#d4af37;font-size:11.5px;text-align:right;vertical-align:middle;font-weight:700;border-bottom:1px solid #1e2a45;">${fmtMoney(it.subtotal)}</td>
    </tr>`;
  }).join("");

  return `
<div id="pdf-premium-root" style="
  width:794px;
  background:#0a0f1c;
  background-image:radial-gradient(ellipse at top, #131a2e 0%, #0a0f1c 60%);
  color:#e8ecf5;
  font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
  -webkit-print-color-adjust:exact;
  print-color-adjust:exact;
  padding:28px;
  box-sizing:border-box;
">
  <div style="padding:0;background:transparent;">


    <!-- HEADER: LOGO + TITULO + ORCAMENTO PREMIUM + QUALIDADE -->
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:18px;">

      <!-- LEFT: Logo + Company Name -->
      <div style="display:flex;align-items:center;gap:16px;flex:1;">
        <img src="${logoB64}"
             alt="Grupo Alper"
             style="width:68px;height:68px;object-fit:contain;flex-shrink:0;"
             crossorigin="anonymous" />
        <div>
          <div style="color:#fff;font-size:24px;font-weight:300;letter-spacing:3px;line-height:1.1;">GRUPO ALPER</div>
          <div style="color:#d4af37;font-size:16px;font-weight:300;letter-spacing:9px;margin-top:1px;line-height:1.1;">D I R E C T</div>
          <div style="color:#6b7a9a;font-size:8.5px;margin-top:5px;letter-spacing:0.8px;">Excelência em Atendimento ao Cliente</div>
        </div>
      </div>

      <!-- CENTER: Orçamento Premium -->
      <div style="border:1.5px solid #c9a227;border-radius:10px;padding:12px 24px;text-align:center;background:linear-gradient(180deg,#131a2e,#0a0f1c);min-width:175px;flex-shrink:0;">
        <div style="color:#6b7a9a;font-size:8.5px;letter-spacing:3.5px;text-transform:uppercase;">Orçamento</div>
        <div style="color:#d4af37;font-size:24px;font-weight:800;letter-spacing:2px;margin:4px 0;line-height:1;">PREMIUM</div>
        <div style="display:flex;justify-content:center;gap:4px;margin-top:2px;">
          <span style="color:#d4af37;font-size:12px;line-height:1;">&#9733;</span>
          <span style="color:#d4af37;font-size:12px;line-height:1;">&#9733;</span>
          <span style="color:#d4af37;font-size:12px;line-height:1;">&#9733;</span>
          <span style="color:#d4af37;font-size:12px;line-height:1;">&#9733;</span>
          <span style="color:#d4af37;font-size:12px;line-height:1;">&#9733;</span>
        </div>
      </div>

      <!-- RIGHT: Qualidade badge -->
      <div style="border:1.5px solid #c9a227;border-radius:10px;padding:12px 14px;text-align:center;background:linear-gradient(180deg,#131a2e,#0a0f1c);flex-shrink:0;">
        <div style="width:32px;height:32px;margin:0 auto;background:linear-gradient(135deg,#d4af37,#8a6a1f);border-radius:4px;display:flex;align-items:center;justify-content:center;">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 2L14.4 8.4L21 9L16 13.8L17.6 20.5L12 17L6.4 20.5L8 13.8L3 9L9.6 8.4L12 2Z" fill="#0a0f1c"/>
          </svg>
        </div>
        <div style="color:#d4af37;font-size:7.5px;letter-spacing:1.2px;margin-top:6px;line-height:1.7;font-weight:600;">QUALIDADE<br/>CONFIANÇA<br/>RESULTADO</div>
      </div>
    </div>

    <!-- META INFO (numero, data) -->
    <div style="display:flex;justify-content:flex-end;margin-bottom:16px;">
      <div style="border:1px solid #1e2a45;border-radius:8px;padding:10px 16px;background:#111827;text-align:right;">
        <div style="color:#6b7a9a;font-size:9px;line-height:1.8;">Página: <span style="color:#e8ecf5;">1/1</span></div>
        <div style="color:#e8ecf5;font-size:10.5px;font-weight:700;line-height:1.8;">N&#186; Or&#231;amento: <span style="color:#d4af37;">${escapeHtml(pedido.numero)}</span></div>
        <div style="color:#6b7a9a;font-size:9px;line-height:1.8;">Emiss&#227;o: <span style="color:#e8ecf5;">${fmtDataHora(pedido.data_emissao)}</span></div>
      </div>
    </div>

    <!-- CARDS CLIENTE / ENDEREÇO -->
    <div style="display:flex;gap:12px;margin-bottom:16px;">
      <div style="flex:1;border:1px solid #1e2a45;border-radius:10px;padding:14px;background:#111827;display:flex;gap:12px;align-items:flex-start;">
        <div style="width:34px;height:34px;border-radius:50%;border:1.5px solid #c9a227;display:flex;align-items:center;justify-content:center;flex-shrink:0;background:linear-gradient(135deg,#1a2035,#0a0f1c);">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" stroke="#d4af37" stroke-width="2" stroke-linecap="round"/>
            <circle cx="12" cy="7" r="4" stroke="#d4af37" stroke-width="2"/>
          </svg>
        </div>
        <div style="font-size:10px;line-height:1.7;flex:1;">
          <div style="color:#d4af37;font-weight:700;letter-spacing:1.5px;font-size:8.5px;margin-bottom:6px;">DADOS DO CLIENTE</div>
          <div><span style="color:#6b7a9a;">Razão Social:</span> <span style="color:#fff;font-weight:600;">${escapeHtml(c.razao_social)}</span></div>
          ${c.nome_fantasia ? `<div><span style="color:#6b7a9a;">Fantasia:</span> <span style="color:#e8ecf5;">${escapeHtml(c.nome_fantasia)}</span></div>` : ""}
          ${c.cnpj ? `<div><span style="color:#6b7a9a;">CNPJ:</span> <span style="color:#e8ecf5;">${escapeHtml(c.cnpj)}</span></div>` : ""}
        </div>
      </div>

      <div style="flex:1;border:1px solid #1e2a45;border-radius:10px;padding:14px;background:#111827;display:flex;gap:12px;align-items:flex-start;">
        <div style="width:34px;height:34px;border-radius:50%;border:1.5px solid #c9a227;display:flex;align-items:center;justify-content:center;flex-shrink:0;background:linear-gradient(135deg,#1a2035,#0a0f1c);">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" stroke="#d4af37" stroke-width="2"/>
            <circle cx="12" cy="10" r="3" stroke="#d4af37" stroke-width="2"/>
          </svg>
        </div>
        <div style="font-size:10px;line-height:1.7;flex:1;">
          <div style="color:#d4af37;font-weight:700;letter-spacing:1.5px;font-size:8.5px;margin-bottom:6px;">LOCALIZAÇÃO</div>
          ${enderecoFull ? `<div><span style="color:#6b7a9a;">Endereço:</span> <span style="color:#e8ecf5;">${escapeHtml(enderecoFull)}</span></div>` : `<div style="color:#6b7a9a;">Endereço não informado</div>`}
          <div style="margin-top:3px;"><span style="color:#6b7a9a;">Vendedor:</span> <span style="color:#fff;font-weight:600;">${escapeHtml(pedido.vendedor_nome)}</span></div>
        </div>
      </div>
    </div>

    <!-- TABELA DE ITENS -->
    <div style="margin-bottom:16px;border:1px solid #1e2a45;border-radius:10px;overflow:hidden;background:#0f1525;">
      <table style="width:100%;border-collapse:collapse;">
        <thead>
          <tr style="background:#111827;">
            <th style="padding:11px 10px;text-align:left;color:#d4af37;font-size:9px;letter-spacing:2px;font-weight:700;border-bottom:1px solid #c9a227;">CÓDIGO</th>
            <th style="padding:11px 10px;text-align:left;color:#d4af37;font-size:9px;letter-spacing:2px;font-weight:700;border-bottom:1px solid #c9a227;">DESCRIÇÃO</th>
            <th style="padding:11px 10px;text-align:center;color:#d4af37;font-size:9px;letter-spacing:2px;font-weight:700;border-bottom:1px solid #c9a227;">UN.</th>
            <th style="padding:11px 10px;text-align:center;color:#d4af37;font-size:9px;letter-spacing:2px;font-weight:700;border-bottom:1px solid #c9a227;">QTD.</th>
            <th style="padding:11px 10px;text-align:right;color:#d4af37;font-size:9px;letter-spacing:2px;font-weight:700;border-bottom:1px solid #c9a227;">CUBAGEM</th>
            <th style="padding:11px 10px;text-align:right;color:#d4af37;font-size:9px;letter-spacing:2px;font-weight:700;border-bottom:1px solid #c9a227;">UNITÁRIO R$</th>
            <th style="padding:11px 10px;text-align:right;color:#d4af37;font-size:9px;letter-spacing:2px;font-weight:700;border-bottom:1px solid #c9a227;">TOTAL R$</th>
          </tr>
        </thead>
        <tbody>${itensRows}</tbody>
      </table>
    </div>

    <!-- DESTAQUES + TOTAIS -->
    <div class="pdf-keep" style="display:flex;gap:12px;margin-bottom:16px;break-inside:avoid;page-break-inside:avoid;">

      <div style="flex:1;border:1px solid #1e2a45;border-radius:10px;padding:16px;background:#111827;">
        <div style="color:#d4af37;font-weight:700;letter-spacing:2px;font-size:9px;margin-bottom:14px;">DESTAQUES</div>
        <div style="display:flex;gap:10px;align-items:flex-start;margin-bottom:12px;">
          <div style="width:28px;height:28px;border-radius:50%;border:1.5px solid #c9a227;display:flex;align-items:center;justify-content:center;flex-shrink:0;background:linear-gradient(135deg,#1a2035,#0a0f1c);">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" stroke="#d4af37" stroke-width="2" stroke-linejoin="round"/></svg>
          </div>
          <div style="font-size:9.5px;line-height:1.5;">
            <div style="color:#d4af37;font-weight:700;letter-spacing:0.8px;font-size:9px;">PRODUTOS DE ALTA QUALIDADE</div>
            <div style="color:#6b7a9a;margin-top:1px;">Garantia de procedência e desempenho.</div>
          </div>
        </div>
        <div style="display:flex;gap:10px;align-items:flex-start;margin-bottom:12px;">
          <div style="width:28px;height:28px;border-radius:50%;border:1.5px solid #c9a227;display:flex;align-items:center;justify-content:center;flex-shrink:0;background:linear-gradient(135deg,#1a2035,#0a0f1c);">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><rect x="1" y="3" width="15" height="13" rx="2" stroke="#d4af37" stroke-width="2"/><path d="M16 8h4l3 5v3h-7V8z" stroke="#d4af37" stroke-width="2" stroke-linejoin="round"/><circle cx="5.5" cy="18.5" r="2.5" stroke="#d4af37" stroke-width="2"/><circle cx="18.5" cy="18.5" r="2.5" stroke="#d4af37" stroke-width="2"/></svg>
          </div>
          <div style="font-size:9.5px;line-height:1.5;">
            <div style="color:#d4af37;font-weight:700;letter-spacing:0.8px;font-size:9px;">ENTREGA ÁGIL E SEGURA</div>
            <div style="color:#6b7a9a;margin-top:1px;">Compromisso com o prazo e eficiência.</div>
          </div>
        </div>
        <div style="display:flex;gap:10px;align-items:flex-start;">
          <div style="width:28px;height:28px;border-radius:50%;border:1.5px solid #c9a227;display:flex;align-items:center;justify-content:center;flex-shrink:0;background:linear-gradient(135deg,#1a2035,#0a0f1c);">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M3 18v-6a9 9 0 0 1 18 0v6" stroke="#d4af37" stroke-width="2" stroke-linecap="round"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" stroke="#d4af37" stroke-width="2"/></svg>
          </div>
          <div style="font-size:9.5px;line-height:1.5;">
            <div style="color:#d4af37;font-weight:700;letter-spacing:0.8px;font-size:9px;">ATENDIMENTO ESPECIALIZADO</div>
            <div style="color:#6b7a9a;margin-top:1px;">Suporte dedicado em todas as etapas.</div>
          </div>
        </div>
      </div>

      <div style="flex:1;border:1px solid #1e2a45;border-radius:10px;padding:16px;background:#111827;display:flex;flex-direction:column;justify-content:space-between;">
        <div style="font-size:10.5px;line-height:2.1;">
          <div style="display:flex;justify-content:space-between;border-bottom:1px solid #1e2a45;padding-bottom:5px;"><span style="color:#6b7a9a;">Total de Itens:</span><span style="color:#e8ecf5;font-weight:600;">${totalItens}</span></div>
          <div style="display:flex;justify-content:space-between;border-bottom:1px solid #1e2a45;padding-bottom:5px;padding-top:5px;"><span style="color:#6b7a9a;">Total de Cubagem:</span><span style="color:#e8ecf5;font-weight:600;">${pedido.cubagem_total.toFixed(4)} m³</span></div>
          <div style="display:flex;justify-content:space-between;padding-top:5px;"><span style="color:#6b7a9a;">Totalizador R$:</span><span style="color:#e8ecf5;font-weight:600;">${fmtMoney(pedido.total)}</span></div>
        </div>
        <div style="margin-top:16px;border:1.5px solid #c9a227;border-radius:8px;padding:14px 16px;background:linear-gradient(135deg,#1a2035,#0a0f1c);display:flex;justify-content:space-between;align-items:center;">
          <span style="color:#d4af37;font-weight:700;font-size:11px;letter-spacing:2px;">VALOR TOTAL R$</span>
          <span style="color:#d4af37;font-weight:800;font-size:22px;letter-spacing:0.5px;">${fmtMoney(pedido.total)}</span>
        </div>
      </div>
    </div>

    <!-- ASSINATURA -->
    <div class="pdf-keep" style="margin-bottom:14px;border:1px solid #1e2a45;border-radius:10px;padding:16px;background:#111827;display:flex;justify-content:space-between;align-items:center;gap:20px;break-inside:avoid;page-break-inside:avoid;">

      <div style="display:flex;gap:12px;align-items:center;">
        <div style="width:40px;height:40px;border-radius:50%;border:1.5px solid #c9a227;display:flex;align-items:center;justify-content:center;flex-shrink:0;background:linear-gradient(135deg,#1a2035,#0a0f1c);">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="8" r="6" stroke="#d4af37" stroke-width="1.5"/><path d="M2.5 20.5s1.5-5 9.5-5 9.5 5 9.5 5" stroke="#d4af37" stroke-width="1.5" stroke-linecap="round"/></svg>
        </div>
        <div style="font-size:10px;line-height:1.6;color:#dce3f0;">
          <div>Agradecemos pela preferência.</div>
          <div>Conte sempre com o <span style="color:#d4af37;font-weight:700;">Grupo Alper Direct</span>.</div>
        </div>
      </div>
      <div style="text-align:center;min-width:200px;">
        <div style="font-family:'Brush Script MT','Lucida Handwriting',cursive;color:#d4af37;font-size:26px;line-height:1;border-bottom:1px solid #1e2a45;padding-bottom:8px;">${escapeHtml(assinaturaNome)}</div>
        <div style="color:#6b7a9a;font-size:8.5px;letter-spacing:1.5px;margin-top:6px;">Vendedor Responsável</div>
      </div>
    </div>

    <!-- TAGLINE -->
    <div class="pdf-keep" style="text-align:center;padding-top:10px;border-top:1px solid #1e2a45;break-inside:avoid;page-break-inside:avoid;">

      <div style="color:#c9a227;font-size:9.5px;letter-spacing:3.5px;font-weight:600;">MAIS QUE PRODUTOS, ENTREGAMOS SOLUÇÕES.</div>
      <div style="margin-top:10px;display:flex;justify-content:center;gap:28px;color:#6b7a9a;font-size:8.5px;letter-spacing:1.5px;">
        <span style="display:flex;align-items:center;gap:4px;">
          <svg width="9" height="9" viewBox="0 0 24 24" fill="none"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" stroke="#6b7a9a" stroke-width="2"/></svg>
          CONFIANÇA
        </span>
        <span style="display:flex;align-items:center;gap:4px;">
          <svg width="9" height="9" viewBox="0 0 24 24" fill="none"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" stroke="#6b7a9a" stroke-width="2"/></svg>
          QUALIDADE
        </span>
        <span style="display:flex;align-items:center;gap:4px;">
          <svg width="9" height="9" viewBox="0 0 24 24" fill="none"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" stroke="#6b7a9a" stroke-width="2"/></svg>
          AGILIDADE
        </span>
        <span style="display:flex;align-items:center;gap:4px;">
          <svg width="9" height="9" viewBox="0 0 24 24" fill="none"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" stroke="#6b7a9a" stroke-width="2"/><circle cx="9" cy="7" r="4" stroke="#6b7a9a" stroke-width="2"/><path d="M23 21v-2a4 4 0 0 0-3-3.87" stroke="#6b7a9a" stroke-width="2"/><path d="M16 3.13a4 4 0 0 1 0 7.75" stroke="#6b7a9a" stroke-width="2"/></svg>
          PARCERIA
        </span>
      </div>
    </div>

  </div>
</div>
  `;
};

const gerarOrcamentoPremium = async (pedido: PedidoPDFData) => {
  const wrapper = document.createElement("div");
  wrapper.style.position = "fixed";
  wrapper.style.left = "-10000px";
  wrapper.style.top = "0";
  wrapper.style.zIndex = "-1";
  wrapper.style.background = "#0a0f1c";
  wrapper.innerHTML = buildPremiumHTML(pedido, grupoAlperLogoBranco);
  document.body.appendChild(wrapper);

  try {
    if ((document as any).fonts?.ready) {
      try { await (document as any).fonts.ready; } catch {}
    }
    await new Promise((r) => setTimeout(r, 150));

    const root = wrapper.querySelector("#pdf-premium-root") as HTMLElement;

    const canvas = await html2canvas(root, {
      scale: 2,
      backgroundColor: "#0a0f1c",
      useCORS: true,
      allowTaint: true,
      logging: false,
      imageTimeout: 15000,
      windowWidth: root.scrollWidth,
    });

    const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();

    // Largura da imagem = largura da página (sem margens brancas)
    const imgWmm = pageW;
    const imgHmm = (canvas.height * imgWmm) / canvas.width;

    const imgData = canvas.toDataURL("image/jpeg", 0.95);

    let heightLeft = imgHmm;
    let position = 0;

    // Preenche fundo escuro antes de qualquer addImage para evitar branco
    const paintBg = () => {
      pdf.setFillColor(10, 15, 28);
      pdf.rect(0, 0, pageW, pageH, "F");
    };

    paintBg();
    pdf.addImage(imgData, "JPEG", 0, position, imgWmm, imgHmm);
    heightLeft -= pageH;

    while (heightLeft > 0) {
      position -= pageH;
      pdf.addPage();
      paintBg();
      pdf.addImage(imgData, "JPEG", 0, position, imgWmm, imgHmm);
      heightLeft -= pageH;
    }

    const slug = (pedido.cliente.nome_fantasia || pedido.cliente.razao_social || "Cliente")
      .replace(/[^a-zA-Z0-9]+/g, "_").slice(0, 30);
    const stamp = pedido.data_emissao.toISOString().slice(0, 10);
    pdf.save(`Orcamento_Premium_${slug}_${stamp}.pdf`);
  } finally {
    document.body.removeChild(wrapper);
  }
};


// ============================================================
//  ENTRY POINT
// ============================================================
export const gerarPedidoPDF = (
  pedido: PedidoPDFData,
  opts: { modo?: PedidoPDFModo } = {},
) => {
  const modo: PedidoPDFModo = opts.modo ?? "completo";
  if (modo === "logistica") {
    gerarRomaneioLogistica(pedido);
    return;
  }
  // completo → Premium HTML
  void gerarOrcamentoPremium(pedido);
};
