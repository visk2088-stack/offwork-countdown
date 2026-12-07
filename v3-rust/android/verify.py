"""Verify the original bridge contract and optionally inspect a built APK (Python 3)."""
import argparse
import pathlib
import re
import struct
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
JAVA = ROOT / 'android/src/main/java/com/offwork/countdown'
BRIDGE = 'Lcom/cute/offwork/widget/MainActivity$ReminderBridge;'
ENTRY = 'https://appassets.androidplatform.net/assets/index.html'


def check(condition, detail):
    if not condition:
        raise SystemExit('FAIL: ' + detail)


def check_dex_contract():
    data = (ROOT / 'classes.dex').read_bytes()
    uint = lambda offset: struct.unpack_from('<I', data, offset)[0]
    strings = []
    for i in range(uint(56)):
        pos = uint(uint(60) + 4 * i)
        while data[pos] & 0x80:
            pos += 1
        strings.append(data[pos + 1:data.index(0, pos + 1)].decode('utf-8', errors='replace'))
    types = [strings[uint(uint(68) + 4*i)] for i in range(uint(64))]
    expected = set()
    for i in range(uint(88)):
        owner, _, name = struct.unpack_from('<HHI', data, uint(92) + 8*i)
        method = strings[name]
        if types[owner] == BRIDGE and method[0].isalpha() and not method.startswith('lambda$'):
            expected.add(method)
    source = (JAVA / 'MainActivity.java').read_text(encoding='utf-8')
    exposed = set(re.findall(r'@JavascriptInterface\s+public\s+\w+\s+(\w+)\(', source))
    check(exposed == expected | {'call'}, f'JS bridge changed: {exposed ^ (expected | {"call"})}')
    check(ENTRY in strings, 'unknown original storage origin')
    print(f'Original DEX: {len(expected)} reminder methods matched, plus OffworkNative.call.')


def check_apk(path):
    with zipfile.ZipFile(path) as apk, open(path, 'rb') as raw:
        for asset in (ROOT / 'assets').rglob('*'):
            if asset.is_file():
                name = 'assets/' + asset.relative_to(ROOT / 'assets').as_posix()
                check(apk.read(name) == asset.read_bytes(), 'stale packaged asset ' + name)
        check('classes.dex' in apk.namelist(), 'missing application DEX')
        for abi, machine in [('arm64-v8a', 183), ('x86_64', 62)]:
            info = apk.getinfo(f'lib/{abi}/liboffwork_core.so')
            raw.seek(info.header_offset + 26)
            fname, extra = struct.unpack('<HH', raw.read(4))
            address = info.header_offset + 30 + fname + extra
            check(info.compress_type == zipfile.ZIP_STORED and address % 16384 == 0,
                  abi + ' shared object is compressed or not 16 KiB ZIP-aligned')
            data = apk.read(info)
            check(data[:6] == b'\x7fELF\x02\x01' and struct.unpack_from('<H', data, 18)[0] == machine,
                  abi + ' ELF architecture mismatch')
            off = struct.unpack_from('<Q', data, 32)[0]
            size, count = struct.unpack_from('<HH', data, 54)
            for i in range(count):
                ptype, _, offset, vaddr, _, _, _, align = struct.unpack_from('<IIQQQQQQ', data, off + i * size)
                if ptype == 1:
                    check(align >= 16384 and (offset - vaddr) % 16384 == 0, abi + ' LOAD segment alignment')
            for symbol in ['NativeCore_call'] + ['NativeDock_' + op for op in ('layout','down','batch','up','cancel','frame')]:
                check(('Java_com_offwork_countdown_' + symbol + '\x00').encode() in data, abi + ' JNI method missing: ' + symbol)
        print('APK: bundled assets match source, both 64-bit JNI libraries present and 16 KiB aligned.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk', nargs='?', type=pathlib.Path)
    args = parser.parse_args()
    check_dex_contract()
    if args.apk:
        check_apk(args.apk)
