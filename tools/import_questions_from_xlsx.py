#!/usr/bin/env python3
import argparse
import json
import re
import sys
import zipfile
from html import unescape
from pathlib import Path
from xml.etree import ElementTree as ET


TOPICS = [
    'A Verdadeira Espiritualidade',
    'O Advogado Divino',
    'O Remédio para o Pecado',
    'Identificando o Verdadeiro Cristão',
    'Não Ame o que Deus Odeia',
    'Cuidado com os Anticristos',
    'Os Filhos de Deus',
    'Não Creia em Qualquer Um',
    'Deus é Amor',
    'Todo Cristão é um Vencedor',
    'Agarre-se à Verdade',
    'Retratos de Crentes',
    'Vamos à Batalha',
]

HEADER_ALIASES = {
    'Column 9': 'id',
    'ID': 'id',
    'Tema': 'tema',
    'Tipo': 'tipo',
    'Nível': 'nivel',
    'Nivel': 'nivel',
    'Pergunta': 'pergunta',
    'Alternativas': 'alternativas',
    'Resposta': 'resposta',
    'Referência': 'referencia',
    'Referencia': 'referencia',
    'Obs': 'referencia',
    'Observação': 'referencia',
    'Observacao': 'referencia',
    'Professor': 'professor',
    'Explicação': 'explicacao',
    'Explicacao': 'explicacao',
    'Extra': 'marcador',
    'Categoria': 'marcador',
    'Marcador': 'marcador',
    'Especial': 'marcador',
}

REQUIRED_FIELDS = ['id', 'tema', 'tipo', 'pergunta', 'resposta']
NS = {
    'main': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main',
    'rel': 'http://schemas.openxmlformats.org/package/2006/relationships',
}


def main():
    parser = argparse.ArgumentParser(
        description='Importa uma planilha .xlsx de perguntas da EBD para src/data/questions.js.'
    )
    parser.add_argument('source', help='Caminho da planilha .xlsx')
    parser.add_argument(
        '--output',
        default='src/data/questions.js',
        help='Arquivo JS gerado. Padrao: src/data/questions.js',
    )
    parser.add_argument(
        '--report',
        default='work/question-import-report.json',
        help='Relatorio JSON gerado. Padrao: work/question-import-report.json',
    )
    args = parser.parse_args()

    source_path = Path(args.source).expanduser()
    output_path = Path(args.output)
    report_path = Path(args.report)

    if not source_path.exists():
        raise SystemExit(f'Planilha nao encontrada: {source_path}')

    rows = read_first_sheet(source_path)
    questions, report = convert_rows(rows)

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(build_questions_js(questions), encoding='utf-8')

    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')

    print(json.dumps(report, ensure_ascii=False, indent=2))


def read_first_sheet(xlsx_path):
    with zipfile.ZipFile(xlsx_path) as archive:
        shared_strings = read_shared_strings(archive)
        first_sheet_path = get_first_sheet_path(archive)
        root = ET.fromstring(archive.read(first_sheet_path))
        rows = []

        for row in root.findall('.//main:sheetData/main:row', NS):
            values = {}
            for cell in row.findall('main:c', NS):
                reference = cell.attrib.get('r', '')
                column_index = column_to_index(re.sub(r'\d+', '', reference))
                values[column_index] = read_cell_value(cell, shared_strings)

            if values:
                max_column = max(values)
                row_values = [values.get(index, '') for index in range(1, max_column + 1)]

                if any(row_values):
                    rows.append(row_values)

        return rows


def read_shared_strings(archive):
    try:
        root = ET.fromstring(archive.read('xl/sharedStrings.xml'))
    except KeyError:
        return []

    strings = []
    for item in root.findall('main:si', NS):
        parts = []
        for text_node in item.findall('.//main:t', NS):
            parts.append(text_node.text or '')
        strings.append(''.join(parts))
    return strings


def get_first_sheet_path(archive):
    workbook = ET.fromstring(archive.read('xl/workbook.xml'))
    relationships = ET.fromstring(archive.read('xl/_rels/workbook.xml.rels'))
    first_sheet = workbook.find('.//main:sheets/main:sheet', NS)

    if first_sheet is None:
        raise ValueError('A planilha nao possui abas.')

    rel_id = first_sheet.attrib['{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id']
    targets = {
        relationship.attrib['Id']: relationship.attrib['Target']
        for relationship in relationships.findall('rel:Relationship', NS)
    }
    target = targets[rel_id].lstrip('/')
    return target if target.startswith('xl/') else f'xl/{target}'


def read_cell_value(cell, shared_strings):
    cell_type = cell.attrib.get('t')

    if cell_type == 'inlineStr':
        return normalize_text(''.join(text.text or '' for text in cell.findall('.//main:t', NS)))

    value_node = cell.find('main:v', NS)
    if value_node is None:
        return ''

    raw_value = value_node.text or ''

    if cell_type == 's':
        return normalize_text(shared_strings[int(raw_value)])

    return normalize_text(raw_value)


def convert_rows(rows):
    if not rows:
        raise ValueError('A planilha esta vazia.')

    headers = [HEADER_ALIASES.get(value, value) for value in rows[0]]
    missing_optional_columns = [
        field for field in ('referencia', 'explicacao') if field not in headers
    ]
    questions = []
    incomplete_rows = []
    formatting_issues = []
    unknown_theme_rows = []
    duplicate_ids = []
    generated_ids = []
    seen_ids = set()

    for row_number, row in enumerate(rows[1:], start=2):
        if not any(row):
            continue

        raw_record = {headers[index]: row[index] if index < len(row) else '' for index in range(len(headers))}
        question = normalize_question(raw_record)

        if not question['id']:
            question['id'] = f'P{len(questions) + 1:03d}'
            generated_ids.append({
                'row': row_number,
                'id': question['id'],
                'message': 'ID tecnico gerado porque a planilha nao possui coluna ID.',
            })

        missing_fields = [field for field in REQUIRED_FIELDS if not question[field]]

        if question['tipo'] == 'Alternativa' and not question['alternativas']:
            missing_fields.append('alternativas')

        if missing_fields:
            incomplete_rows.append({
                'row': row_number,
                'id': question['id'],
                'missingFields': missing_fields,
            })

        if question['tema'] and question['tema'] not in TOPICS:
            unknown_theme_rows.append({
                'row': row_number,
                'id': question['id'],
                'tema': question['tema'],
            })

        if question['id'] in seen_ids:
            duplicate_ids.append({
                'row': row_number,
                'id': question['id'],
            })
        elif question['id']:
            seen_ids.add(question['id'])

        if question['tipo'] not in ('Aberta', 'Alternativa'):
            formatting_issues.append({
                'row': row_number,
                'id': question['id'],
                'field': 'tipo',
                'value': question['tipo'],
                'message': 'Tipo diferente de Aberta ou Alternativa.',
            })

        if question['nivel'] and question['nivel'] not in ('FÁCIL', 'MÉDIO', 'DIFÍCIL'):
            formatting_issues.append({
                'row': row_number,
                'id': question['id'],
                'field': 'nivel',
                'value': question['nivel'],
                'message': 'Nivel diferente de FÁCIL, MÉDIO ou DIFÍCIL.',
            })

        if question['tipo'] == 'Alternativa' and question['resposta'] not in ('A', 'B', 'C', 'D', 'E'):
            formatting_issues.append({
                'row': row_number,
                'id': question['id'],
                'field': 'resposta',
                'value': question['resposta'],
                'message': 'Resposta de alternativa fora do padrao A, B, C, D ou E.',
            })

        if question['tipo'] == 'Alternativa' and has_option_e(question['alternativas']):
            formatting_issues.append({
                'row': row_number,
                'id': question['id'],
                'field': 'alternativas',
                'value': 'E',
                'message': 'A planilha possui alternativa E; a interface da V1 deve renderizar alternativas dinamicamente.',
            })

        questions.append(question)

    counts_by_theme = [
        {
            'tema': topic,
            'quantidade': sum(1 for question in questions if question['tema'] == topic),
        }
        for topic in TOPICS
    ]

    report = {
        'sourceRows': len(rows) - 1,
        'importedQuestions': len(questions),
        'countsByTheme': counts_by_theme,
        'emptyThemes': [item['tema'] for item in counts_by_theme if item['quantidade'] == 0],
        'lowQuestionThemes': [item for item in counts_by_theme if 0 < item['quantidade'] < 3],
        'incompleteRows': incomplete_rows,
        'unknownThemeRows': unknown_theme_rows,
        'duplicateIds': duplicate_ids,
        'generatedIds': generated_ids,
        'missingSequentialIds': get_missing_sequential_ids(questions),
        'missingOptionalColumns': missing_optional_columns,
        'formattingIssues': formatting_issues,
    }

    return questions, report


def normalize_question(record):
    tipo = normalize_text(record.get('tipo', ''))

    return {
        'id': normalize_text(record.get('id', '')),
        'tema': normalize_text(record.get('tema', '')),
        'tipo': tipo,
        'nivel': normalize_text(record.get('nivel', '')),
        'pergunta': normalize_text(record.get('pergunta', '')),
        'alternativas': parse_alternatives(record.get('alternativas', '')),
        'resposta': normalize_text(record.get('resposta', '')),
        'referencia': normalize_text(record.get('referencia', '')),
        'professor': normalize_text(record.get('professor', '')),
        'explicacao': normalize_text(record.get('explicacao', '')),
        'marcador': normalize_text(record.get('marcador', '')),
    }


def parse_alternatives(value):
    text = normalize_text(value)

    if not text:
        return None

    patterns = [
        r'(?:^|\n+)\s*([A-E])\s*\)\s*',
        r'(?:^|\|\s*)\s*([A-E])\s+',
    ]

    for pattern in patterns:
        matches = list(re.finditer(pattern, text))
        if len(matches) >= 2:
            alternatives = {}
            for index, match in enumerate(matches):
                label = match.group(1)
                start = match.end()
                end = matches[index + 1].start() if index + 1 < len(matches) else len(text)
                alternatives[label] = text[start:end].strip().strip('|').strip()
            return alternatives

    return {'texto': text}


def has_option_e(alternatives):
    return isinstance(alternatives, dict) and 'E' in alternatives


def get_missing_sequential_ids(questions):
    numbers = sorted(
        int(match.group(1))
        for question in questions
        if (match := re.fullmatch(r'P(\d+)', question['id']))
    )

    if not numbers:
        return []

    existing_numbers = set(numbers)
    return [
        f'P{number:03d}'
        for number in range(numbers[0], numbers[-1] + 1)
        if number not in existing_numbers
    ]


def build_questions_js(questions):
    json_text = json.dumps(questions, ensure_ascii=False, indent=2)
    return (
        '// Arquivo gerado automaticamente por tools/import_questions_from_xlsx.py.\n'
        '// Fonte oficial da V1: planilha de perguntas da revisão EBD.\n'
        '// Para atualizar, execute o importador apontando para uma nova planilha .xlsx.\n\n'
        f'export const questions = {json_text};\n'
    )


def normalize_text(value):
    if value is None:
        return ''
    return unescape(str(value)).replace('\r\n', '\n').replace('\r', '\n').strip()


def column_to_index(column):
    index = 0
    for character in column:
        index = index * 26 + ord(character.upper()) - ord('A') + 1
    return index


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        print(f'Erro ao importar perguntas: {error}', file=sys.stderr)
        raise SystemExit(1)
