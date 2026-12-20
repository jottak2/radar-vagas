#!/usr/bin/env python3
"""
Gera data/vagas.js a partir da leitura da planilha de vagas (Claude Sheets).

Uso:
    python3 scripts/gerar_vagas.py leitura.json [data/vagas.js]

`leitura.json` é o resultado de um `readCells` da aba "Vagas" (A1:I...),
com o objeto "rows" (linhas numeradas) dentro de "value" ou na raiz.
A primeira linha é o cabeçalho:
Vaga | Empresa | Local e modalidade | Aderência | Status | Link | Observações | Tipo | Publicada em | Agência (porte)
"""
import csv
import json
import os
import re
import sys
from datetime import datetime, timezone, timedelta

PLANILHA_URL = "https://claude.ai/artifact/SMu9EpjfEewV5nqZhCjUuo"
TZ_SP = timezone(timedelta(hours=-3))


def texto(cell):
    if cell is None:
        return ""
    if isinstance(cell, dict):
        if "markdown" in cell:
            return re.sub(r"\[([^\]]*)\]\(([^)]*)\)", r"\1", cell["markdown"]).strip()
        if "date" in cell:
            return cell["date"]
        if "value" in cell:
            return texto(cell["value"])
        if "shown" in cell:
            return str(cell["shown"])
        return ""
    return str(cell).strip()


def link(cell):
    if isinstance(cell, dict) and "markdown" in cell:
        m = re.search(r"\((https?://[^)\s]+)\)", cell["markdown"])
        return m.group(1) if m else ""
    s = texto(cell)
    return s if s.startswith("http") else ""


def data_iso(cell):
    if isinstance(cell, dict):
        if "date" in cell:
            return cell["date"]
        if "dateTime" in cell:
            return cell["dateTime"][:10]
        if "value" in cell:
            return data_iso(cell["value"])
    s = texto(cell)
    m = re.match(r"(\d{4}-\d{2}-\d{2})", s)
    if m:
        return m.group(1)
    m = re.match(r"(\d{2})/(\d{2})/(\d{4})", s)
    if m:
        return f"{m.group(3)}-{m.group(2)}-{m.group(1)}"
    return None


import re as _re
def fora_do_perfil(titulo, aderencia, obs, tipo):
    """Perfil da Nanda (07/12): Diretor de Arte Júnior, Designer pleno e sênior, Assistente de Arte.
    Fica de fora: aderência baixa, designer júnior (júnior só vale para Diretor de Arte e Assistente),
    vagas que exigem inglês ou espanhol e funções técnicas que não são de criação."""
    t = (titulo or "").lower(); o = (obs or "").lower(); tp = (tipo or "").lower()
    if (aderencia or "").lower() == "baixa":
        return True
    eh_da = "diretor" in t or "diretora" in t or "art director" in t or "direção de arte" in t or "diretor de arte" in tp
    eh_ass = "assistente de arte" in t or "assistente de arte" in tp or "art assistant" in t
    if not eh_da and not eh_ass and _re.search(r"j[uú]nior|\bjr\b|\bjr\.|designer i\b|analista ii", t) and "pleno" not in t:
        return True
    if _re.search(r"ingl[eê]s|espanhol|bil[ií]ngue", t + " " + o):
        return True
    if "técnico de audiovisual" in t or "assistente de produção digital" in t:
        return True
    return False


def main():
    origem = sys.argv[1]
    destino = sys.argv[2] if len(sys.argv) > 2 else "data/vagas.js"
    with open(origem, encoding="utf-8") as f:
        bruto = json.load(f)
    rows = bruto.get("value", bruto).get("rows", bruto.get("rows"))
    if rows is None:
        raise SystemExit("Não achei 'rows' na leitura da planilha.")

    numeros = sorted(int(k) for k in rows.keys())
    vagas = []
    for n in numeros:
        if n == 1:
            continue  # cabeçalho
        r = list(rows[str(n)]) + [None] * 10
        titulo = texto(r[0])
        if not titulo:
            continue
        # vagas encerradas ficam só na planilha (histórico); InfoJobs não entra no site
        # Motion Designer não entra (pedido da Nanda em 04/12)
        # vagas em que já se candidatou ficam só na planilha (pedido em 20/12)
        # só vagas de São Paulo (pedido em 20/12)
        if "são paulo" not in (texto(r[2]) or "").lower():
            continue
        if texto(r[4]) in ("Encerrada", "Candidatado") or "infojobs.com.br" in (link(r[5]) or "") or "motion designer" in titulo.lower():
            continue
        if texto(r[4]) not in ("Candidatado", "Entrevista", "Salva") and fora_do_perfil(titulo, texto(r[3]), texto(r[6]), texto(r[7])):
            continue  # continua na planilha, só não aparece no site
        vagas.append({
            "vaga": titulo,
            "empresa": texto(r[1]),
            "local": texto(r[2]),
            "aderencia": texto(r[3]) or "Média",
            "status": texto(r[4]) or "A candidatar",
            "link": link(r[5]),
            "obs": texto(r[6]),
            "tipo": texto(r[7]),
            "publicada": data_iso(r[8]),
            "agencia": texto(r[9]),  # Grande, Média, Pequena ou vazio (não é agência)
        })

    agora = datetime.now(TZ_SP).strftime("%Y-%m-%dT%H:%M:%S-03:00")
    dados = {"atualizadoEm": agora, "planilhaUrl": PLANILHA_URL, "vagas": vagas}
    with open(destino, "w", encoding="utf-8") as f:
        f.write("/* Gerado automaticamente por scripts/gerar_vagas.py. Não edite à mão. */\n")
        f.write("window.VAGAS_DATA = ")
        json.dump(dados, f, ensure_ascii=False, indent=2)
        f.write(";\n")
    # mesma lista em CSV, na mesma ordem da planilha, para o Google Sheets importar (=IMPORTDATA)
    csv_path = os.path.join(os.path.dirname(destino) or ".", "vagas.csv")
    with open(csv_path, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["Vaga", "Empresa", "Local e modalidade", "Aderência", "Status", "Link", "Observações", "Tipo", "Publicada em", "Agência (porte)"])
        for v in vagas:
            d = v["publicada"]
            w.writerow([v["vaga"], v["empresa"], v["local"], v["aderencia"], v["status"], v["link"], v["obs"], v["tipo"],
                        f"{d[8:10]}/{d[5:7]}/{d[0:4]}" if d else "", v["agencia"]])
    print(f"{len(vagas)} vagas gravadas em {destino} e {csv_path} ({agora})")


if __name__ == "__main__":
    main()
