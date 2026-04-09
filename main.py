"""
Retro Basic Compiler – CLI entry point.

Usage:
    uv run main.py [--tree] [--dump-tree] [--run] <source.bas> [output.txt]

Options:
    --tree        Use the tree-based parser (builds an explicit parse tree,
                  then walks it to emit B-code).  Default is the direct LL(1)
                  stack-based parser with inline semantic actions.
    --dump-tree   Print the parse tree as JSON to stdout (forces --tree mode).
                  Useful for feeding into the graph visualizer.
    --run         Compile and immediately interpret the B-code, printing the
                  program's output.  Demonstrates the full compiler + runtime
                  pipeline end-to-end.

If no output file is given, B-code is written to stdout.
"""

import json
import sys

from src.compiler import compile_and_format, compile_source
from src.interpreter import interpret
from src.lexer import lex
from src.parser_tree import TreeParser
from src.tree import tree_to_dict


def main() -> None:
    args = sys.argv[1:]

    dump_tree = '--dump-tree' in args
    if dump_tree:
        args.remove('--dump-tree')

    run_mode = '--run' in args
    if run_mode:
        args.remove('--run')

    use_tree = dump_tree or ('--tree' in args)
    if '--tree' in args:
        args.remove('--tree')

    if not args:
        # No file argument — read from stdin if it is a pipe/redirect
        if not sys.stdin.isatty():
            source_path = None
            source = sys.stdin.read()
        else:
            print('Usage: python main.py [--tree] [--dump-tree] [--run] <source.bas> [output.txt]', file=sys.stderr)
            print('  --tree        build an explicit parse tree before emitting B-code', file=sys.stderr)
            print('  --dump-tree   print the parse tree as JSON (for the graph visualizer)', file=sys.stderr)
            print('  --run         compile then interpret: run the program and print its output', file=sys.stderr)
            sys.exit(1)
    else:
        source_path = args[0]
        try:
            with open(source_path, 'r') as f:
                source = f.read()
        except FileNotFoundError:
            print(f'Error: file not found: {source_path}', file=sys.stderr)
            sys.exit(1)

    if dump_tree:
        try:
            tokens = lex(source)
            tree = TreeParser().parse_program(tokens)
            print(json.dumps(tree_to_dict(tree), indent=2))
        except SyntaxError as e:
            print(f'Compile error: {e}', file=sys.stderr)
            sys.exit(1)
        return

    if run_mode:
        try:
            bcode = compile_source(source, use_tree=use_tree)
            lines = interpret(bcode)
            print('\n'.join(lines))
        except SyntaxError as e:
            print(f'Compile error: {e}', file=sys.stderr)
            sys.exit(1)
        except RuntimeError as e:
            print(f'Runtime error: {e}', file=sys.stderr)
            sys.exit(1)
        return

    try:
        output = compile_and_format(source, use_tree=use_tree)
    except SyntaxError as e:
        print(f'Compile error: {e}', file=sys.stderr)
        sys.exit(1)

    if len(args) >= 2:
        output_path = args[1]
        with open(output_path, 'w') as f:
            f.write(output + '\n')
        print(f'B-code written to {output_path}')
    else:
        print(output)


if __name__ == '__main__':
    main()

