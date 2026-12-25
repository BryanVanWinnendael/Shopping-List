// Contractgen writes the TypeScript types of the app from the shared contracts and models.
package main

import (
	"fmt"
	"go/ast"
	"go/parser"
	"go/token"
	"log"
	"maps"
	"os"
	"path/filepath"
	"reflect"
	"regexp"
	"slices"
	"strconv"
	"strings"
)

const (
	modelsDir    = "shared/models"
	contractsDir = "shared/contracts"
	outputDir    = "../app/src/types/generated"
	header       = "// THIS IS AN AUTO GENERATED FILE BY SHOPPING LIST CONTRACT GENERATOR. DO NOT EDIT.\n\n"
)

var tsTypes = map[string]string{
	"string": "string", "bool": "boolean",
	"int": "number", "int32": "number", "int64": "number", "float32": "number", "float64": "number",
}

func main() {
	check(os.RemoveAll(outputDir))
	generateModels(parse(modelsDir), filepath.Join(outputDir, "models"))
	generateContracts(parse(contractsDir), filepath.Join(outputDir, "contracts"))
}

// generateModels writes a file for each type.
func generateModels(files map[string]*ast.File, dir string) {
	enums := enumValues(files)
	for _, file := range files {
		for _, spec := range typesOf(file) {
			name := spec.Name.Name
			if values := enums[name]; len(values) > 0 {
				write(dir, name, "", "export type "+name+" =\n  | "+strings.Join(values, "\n  | ")+"\n\n")
				continue
			}
			imports := imports{}
			text := typeText(spec, imports)
			delete(imports, name)
			write(dir, name, imports.text("./"), text)
		}
	}
}

// generateContracts writes a file for each Go file.
func generateContracts(files map[string]*ast.File, dir string) {
	for path, file := range files {
		imports, text := imports{}, ""
		for _, spec := range typesOf(file) {
			text += typeText(spec, imports) + "\n"
		}
		for _, spec := range typesOf(file) {
			delete(imports, spec.Name.Name)
		}
		write(dir, strings.TrimSuffix(filepath.Base(path), ".go"), imports.text("../models/"), text)
	}
}

func parse(dir string) map[string]*ast.File {
	paths, err := filepath.Glob(filepath.Join(dir, "*.go"))
	check(err)
	files := map[string]*ast.File{}
	for _, path := range paths {
		files[path], err = parser.ParseFile(token.NewFileSet(), path, nil, 0)
		check(err)
	}
	return files
}

func typesOf(file *ast.File) []*ast.TypeSpec {
	return specs[*ast.TypeSpec](file)
}

// enumValues returns the constants of each type, with their quotes.
func enumValues(files map[string]*ast.File) map[string][]string {
	enums := map[string][]string{}
	for _, file := range files {
		for _, spec := range specs[*ast.ValueSpec](file) {
			enum, ok := spec.Type.(*ast.Ident)
			if !ok {
				continue
			}
			for _, value := range spec.Values {
				if literal, ok := value.(*ast.BasicLit); ok {
					enums[enum.Name] = append(enums[enum.Name], literal.Value)
				}
			}
		}
	}
	return enums
}

func specs[T ast.Spec](file *ast.File) []T {
	var found []T
	for _, declaration := range file.Decls {
		if group, ok := declaration.(*ast.GenDecl); ok {
			for _, spec := range group.Specs {
				if spec, ok := spec.(T); ok {
					found = append(found, spec)
				}
			}
		}
	}
	return found
}

func typeText(spec *ast.TypeSpec, imports imports) string {
	structure, ok := spec.Type.(*ast.StructType)
	if !ok {
		return fmt.Sprintf("export type %s = %s\n", spec.Name.Name, tsType(spec.Type, imports))
	}

	text := "export interface " + spec.Name.Name + " {\n"
	for _, field := range structure.Fields.List {
		if field.Tag == nil {
			continue
		}
		tag, err := strconv.Unquote(field.Tag.Value)
		check(err)
		name, options, _ := strings.Cut(reflect.StructTag(tag).Get("json"), ",")
		if name == "" {
			continue
		}
		if options == "omitempty" {
			text += fmt.Sprintf("  %s?: %s | null\n", name, tsType(field.Type, imports))
		} else {
			text += fmt.Sprintf("  %s: %s\n", name, tsType(field.Type, imports))
		}
	}
	return text + "}\n"
}

// tsType returns the TypeScript type, and adds the models it uses to the imports.
func tsType(expression ast.Expr, imports imports) string {
	switch t := expression.(type) {
	case *ast.ArrayType:
		return tsType(t.Elt, imports) + "[]"
	case *ast.StarExpr:
		return tsType(t.X, imports)
	case *ast.SelectorExpr:
		return tsType(t.Sel, imports)
	case *ast.Ident:
		if name, ok := tsTypes[t.Name]; ok {
			return name
		}
		imports[t.Name] = true
		return t.Name
	}
	return "unknown"
}

// imports are the names of the models that a file uses.
type imports map[string]bool

func (i imports) text(folder string) string {
	text := ""
	for _, name := range slices.Sorted(maps.Keys(i)) {
		text += fmt.Sprintf("import { %s } from \"%s%s\"\n", name, folder, snakeCase(name))
	}
	if text != "" {
		text += "\n"
	}
	return text
}

func write(dir, name, imports, text string) {
	check(os.MkdirAll(dir, 0755))
	check(os.WriteFile(filepath.Join(dir, snakeCase(name)+".ts"), []byte(header+imports+text), 0644))
}

var upperCase = regexp.MustCompile(`(.)([A-Z])`)

func snakeCase(name string) string {
	return strings.ToLower(upperCase.ReplaceAllString(name, "${1}_${2}"))
}

func check(err error) {
	if err != nil {
		log.Fatal(err)
	}
}
