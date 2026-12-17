from django.contrib import admin

from .models import ClientAccount, ClientCaseAccess, ClientUser

admin.site.register(ClientAccount)
admin.site.register(ClientUser)
admin.site.register(ClientCaseAccess)
