---
layout: page
permalink: /cv/
title: CV
nav: true
nav_order: 3
description:
# To offer a PDF download, put your CV in assets/pdf/ and uncomment the line below.
# cv_pdf: /assets/pdf/CV_Ali_Gholamzadeh.pdf
---

{% if page.cv_pdf %}

<p class="cv-download"><a class="pill-button" href="{{ page.cv_pdf | relative_url }}" target="_blank" rel="noopener"><i class="fa-solid fa-file-arrow-down"></i> Download PDF</a></p>
{% endif %}

{% include cv_timeline.liquid %}
