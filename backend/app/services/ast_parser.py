# ──────────────────────────────────────────────────────────
#  ast_parser.py  –  Extract structural code data
# ──────────────────────────────────────────────────────────

import tree_sitter
import tree_sitter_python
import tree_sitter_javascript
import tree_sitter_typescript

from pydantic import BaseModel
from typing import List, Optional

class ASTNode(BaseModel):
    name: str
    type: str # 'function' | 'class' | 'import'

class ASTAnalysisResult(BaseModel):
    imports: List[str]
    classes: List[str]
    functions: List[str]
    complexity: int = 1
    loc: int = 0

# Initialize Parsers
python_parser = tree_sitter.Parser(tree_sitter.Language(tree_sitter_python.language()))
js_parser = tree_sitter.Parser(tree_sitter.Language(tree_sitter_javascript.language()))
ts_parser = tree_sitter.Parser(tree_sitter.Language(tree_sitter_typescript.language_typescript()))
tsx_parser = tree_sitter.Parser(tree_sitter.Language(tree_sitter_typescript.language_tsx()))

def parse_code(code: str, language: str) -> ASTAnalysisResult:
    """Parse source code to extract structural elements and basic metrics."""
    result = ASTAnalysisResult(imports=[], classes=[], functions=[], complexity=1, loc=0)
    
    if code:
        result.loc = len(code.splitlines())
    
    parser = None
    if language == 'python':
        parser = python_parser
    elif language in ('javascript', 'jsx'):
        parser = js_parser
    elif language == 'typescript':
        parser = ts_parser
    elif language == 'tsx':
        parser = tsx_parser
        
    if not parser or not code:
        return result
        
    try:
        tree = parser.parse(bytes(code, "utf8"))
        
        # We perform a simple DFS traversal
        def traverse(node):
            if language == 'python':
                if node.type in ('import_statement', 'import_from_statement'):
                    # basic text extraction for simplicity in this hackathon
                    result.imports.append(code[node.start_byte:node.end_byte])
                elif node.type == 'class_definition':
                    name_node = node.child_by_field_name('name')
                    if name_node:
                        result.classes.append(code[name_node.start_byte:name_node.end_byte])
                elif node.type == 'function_definition':
                    name_node = node.child_by_field_name('name')
                    if name_node:
                        result.functions.append(code[name_node.start_byte:name_node.end_byte])
                        
            elif language in ('javascript', 'typescript', 'jsx', 'tsx'):
                if node.type == 'import_statement':
                    result.imports.append(code[node.start_byte:node.end_byte])
                elif node.type == 'class_declaration':
                    name_node = node.child_by_field_name('name')
                    if name_node:
                        result.classes.append(code[name_node.start_byte:name_node.end_byte])
                elif node.type in ('function_declaration', 'method_definition'):
                    name_node = node.child_by_field_name('name')
                    if name_node:
                        result.functions.append(code[name_node.start_byte:name_node.end_byte])
                elif node.type == 'variable_declarator':
                    # Check for arrow functions assigned to variables
                    val_node = node.child_by_field_name('value')
                    if val_node and val_node.type == 'arrow_function':
                        name_node = node.child_by_field_name('name')
                        if name_node:
                            result.functions.append(code[name_node.start_byte:name_node.end_byte])

            for child in node.children:
                traverse(child)
                
            # Cyclomatic complexity heuristic
            if node.type in (
                'if_statement', 'for_statement', 'while_statement', 'except_clause', 'elif_clause',
                'catch_clause', 'switch_case', 'ternary_expression'
            ):
                result.complexity += 1
                
        traverse(tree.root_node)
        
    except Exception as e:
        print(f"AST Parsing error: {e}")
        
    return result
