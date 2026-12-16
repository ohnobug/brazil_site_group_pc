from inventory import *

fixes = {
    "id-ID": {
        "rodadas grátis": "putaran gratis",
        "molduras douradas": "bingkai emas",
        "moldura dourada": "bingkai emas",
        "rolos?": "gulungan",
        "grade": "kisi",
        "giro": "putaran",
        "cascata": "runtuhan simbol",
        "formas de ganhar": "kombinasi simbol",
        "Respin até Ganhar": "putaran ulang",
        "prairie": "rumput",
        "símbolos": "simbol",
        "linhas": "garis",
        "rodadas": "putaran",
        "recurso": "fitur",
        "dourado": "emas",
        "multiplicador": "pengali",
    },
    "en-PH": {
        "Rolo": "Reel",
        "Respin até Ganhar": "respin feature",
        "a guaranteed prize": "a separate outcome",
    },
    "pt-BR": {
        "com prêmio garantido": "com uma animação própria",
        "com vitória garantida": "com resultado separado",
        "com mil formas de ganhar": "com 1.024 formas de ganhar",
    },
    "bn-BD": {
        "itu": "ওই",
        "Roda da Sorte": "ভাগ্যের চাকা",
        "formas de ganhar": "প্রতীক মেলানোর",
        "পরিবর্তনকारी": "পরিবর্তনকারী",
    },
}
fixes["id-ID"] = {
    **{
        "Moedas Presas na Tela": "Koin yang terkunci di layar",
        "moedas? misteriosas?": "koin misterius",
        "Moedas?": "koin",
        "ratinho da sorte": "tikus keberuntungan",
        "arara[- ]azul": "makaw biru",
        "azul": "biru",
        "baús?": "peti",
        "peças?": "ubin",
        "búfalo": "bison",
        "dragão": "naga",
        "pirâmide": "piramida",
        "mecânica(?: em)?": "mekanisme",
        "águia": "elang",
        "cinturão": "sabuk",
        "çift": "ganda",
        "évo": "menggambarkan",
        "heroína": "tokoh perempuan",
        "zodíak": "zodiak",
        "retângulo": "persegi panjang",
        "pescador": "pemancing",
        "peixes?": "ikan",
        "tigre": "harimau",
        "premio": "hadiah",
        "entre": "antara",
        "paga": "bayar",
        "urso": "beruang",
        "lobo": "serigala",
        "alce": "rusa besar",
        "pradaria": "padang rumput",
        "amérika": "Amerika",
        "téma": "tema",
        "simbolu": "simbol",
    },
    **fixes["id-ID"],
}
fixes["en-PH"].update(
    {
        "arara[- ]azul": "blue macaw",
        "Moeda Misteriosa": "Mystery Coin",
        "Pescador": "Fisherman",
    }
)


def polish(d, lang):
    def adapt(x):
        for k, v in fixes[lang].items():
            x = re.sub(
                r"(?<!\w)" + k + r"(?!\w)",
                lambda m: v[:1].upper() + v[1:] if m[0][0].isupper() else v,
                x,
                flags=re.I,
            )
        return x.strip().replace("gulungan gulungan", "gulungan")

    return {k: adapt(v) for k, v in d.items()}


def basechecks():
    for lang in langs:
        for k in load(WORK / "inventory.json"):
            f = WORK / "revised" / lang / (k + ".json")
            save(f, polish(load(f), lang))


if __name__ == "__main__":
    basechecks()
