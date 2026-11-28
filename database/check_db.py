import sqlite3 as sql
connection = sql.connect("database.db")
cursor = connection.cursor()

cursor.execute("""
SELECT id, title, price FROM products;
""")

products = cursor.fetchall()

for row in products:
    print(row)

connection.close()