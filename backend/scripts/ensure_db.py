import psycopg

conn = psycopg.connect(
    host="127.0.0.1",
    user="postgres",
    password="ipsdb",
    dbname="postgres",
)
conn.autocommit = True
cur = conn.cursor()
cur.execute("SELECT 1 FROM pg_database WHERE datname=%s", ("e_wakeel_db",))
if cur.fetchone():
    print("exists")
else:
    cur.execute("CREATE DATABASE e_wakeel_db")
    print("created")
cur.close()
conn.close()
