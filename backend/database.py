import psycopg2
from psycopg2.extras import RealDictCursor
import os
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

def get_db_connection():
    try:
        url = DATABASE_URL.replace('postgresql://', '')
        if '@' in url:
            auth_part, host_part = url.split('@', 1)
            if ':' in auth_part:
                username, password = auth_part.split(':', 1)
            else:
                username = auth_part
                password = ''
        else:
            username = 'edu_user'
            password = 'password'
            host_part = 'localhost:5432/edu_platform'

        if '/' in host_part:
            host_port, database = host_part.split('/', 1)
        else:
            host_port = host_part
            database = 'edu_platform'

        if ':' in host_part:
            host, port = host_port.split(':', 1)
            port = int(port)
        else:
            host = host_port
            port = 5432

        conn = psycopg2.connect(
            host=host,
            port=port,
            user=username,
            password=password,
            database=database,
            cursor_factory=RealDictCursor
        )
        return conn
    except Exception as e:
        print(f"Ошибка подключения к PostgreSQL: {e}")
        print(f"Используемая строка: {DATABASE_URL}")
        raise