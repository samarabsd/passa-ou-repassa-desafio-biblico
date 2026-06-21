#!/usr/bin/env python3
import argparse
import json
import re
import sys
import zipfile
from html import unescape
from pathlib import Path
from xml.etree import ElementTree as ET


HEADER_ALIASES = {
    'Nº': 'numero',
    'No': 'numero',
    'Número': 'numero',
    'Numero': 'numero',
    'Desafio': 'titulo',
    'Título': 'titulo',
    'Titulo': 'titulo',
    'Nome': 'titulo',
    'Como funciona': 'explicacao',
    'Explicação': 'explicacao',
    'Explicacao': 'explicacao',
    'Descrição': 'explicacao',
    'Descricao': 'explicacao',
}

REQUIRED_FIELDS = ['titulo', 'explicacao']
NS = {
    'main': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main',
    'rel': 'http://schemas.openxmlformats.org/package/2006/relationships',
}


def main():
    parser = argparse.ArgumentParser(
        description='Importa uma planilha .xlsx de desafios para src/data/challenges.js.'
    )
    parser.add_argument('source', help='Caminho da planilha .xlsx')
    parser.add_argument(
        '--output',
        default='src/data/challenges.js',
        help='Arquivo JS gerado. Padrao: src/data/challenges.js',
    )
    parser.add_argument(
        '--report',
        default='work/challenge-import-report.json',
        help='Relatorio JSON gerado. Padrao: work/challenge-import-report.json',
    )
    args = parser.parse_args()

    source_path = Path(args.source).expanduser()
    output_path = Path(args.output)
    report_path = Path(args.report)

    if not source_path.exists():
        raise SystemExit(f'Planilha nao encontrada: {source_path}')

    rows = read_first_sheet(source_path)
    challenges, report = convert_rows(rows)

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(build_challenges_js(challenges), encoding='utf-8')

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
                    rows.append({
                        'number': int(row.attrib.get('r', len(rows) + 1)),
                        'values': row_values,
                    })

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

    header_index, headers = find_header(rows)
    challenges = []
    incomplete_rows = []
    duplicate_titles = []
    seen_titles = set()

    for row in rows[header_index + 1:]:
        values = row['values']
        if not any(values):
            continue

        raw_record = {
            headers[index]: values[index] if index < len(values) else ''
            for index in range(len(headers))
            if headers[index]
        }
        challenge = normalize_challenge(raw_record, len(challenges) + 1)
        missing_fields = [field for field in REQUIRED_FIELDS if not challenge[field]]

        if missing_fields:
            incomplete_rows.append({
                'row': row['number'],
                'id': challenge['id'],
                'missingFields': missing_fields,
            })

        title_key = challenge['titulo'].casefold()
        if challenge['titulo'] and title_key in seen_titles:
            duplicate_titles.append({
                'row': row['number'],
                'id': challenge['id'],
                'titulo': challenge['titulo'],
            })
        elif challenge['titulo']:
            seen_titles.add(title_key)

        challenges.append(challenge)

    report = {
        'sourceRows': len(rows) - header_index - 1,
        'importedChallenges': len(challenges),
        'headerRow': rows[header_index]['number'],
        'incompleteRows': incomplete_rows,
        'duplicateTitles': duplicate_titles,
        'missingSequentialNumbers': get_missing_sequential_numbers(challenges),
    }

    return challenges, report


def find_header(rows):
    for index, row in enumerate(rows):
        normalized_headers = [HEADER_ALIASES.get(value, value) for value in row['values']]
        if 'titulo' in normalized_headers and 'explicacao' in normalized_headers:
            return index, normalized_headers

    raise ValueError('Nao encontrei cabecalhos de desafio e explicacao na planilha.')


def normalize_challenge(record, fallback_number):
    raw_number = normalize_text(record.get('numero', ''))
    number = parse_number(raw_number) or fallback_number

    return {
        'id': f'D{number:03d}',
        'numero': number,
        'titulo': normalize_text(record.get('titulo', '')),
        'explicacao': normalize_text(record.get('explicacao', '')),
    }


def parse_number(value):
    match = re.search(r'\d+', value)
    return int(match.group(0)) if match else None


def get_missing_sequential_numbers(challenges):
    numbers = sorted(challenge['numero'] for challenge in challenges if challenge['numero'])

    if not numbers:
        return []

    existing_numbers = set(numbers)
    return [
        number
        for number in range(numbers[0], numbers[-1] + 1)
        if number not in existing_numbers
    ]


def build_challenges_js(challenges):
    json_text = json.dumps(challenges, ensure_ascii=False, indent=2)
    return (
        '// Arquivo gerado automaticamente por tools/import_challenges_from_xlsx.py.\n'
        '// Fonte oficial da V1: planilha de desafios 30s.\n'
        '// Para atualizar, execute o importador apontando para uma nova planilha .xlsx.\n\n'
        f'export const challenges = {json_text};\n'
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
        print(f'Erro ao importar desafios: {error}', file=sys.stderr)
        raise SystemExit(1)
