const getInvoiceUrl = (invoice) => {
    if (!invoice) {
        return "#";
    }
    if (invoice.url) {
        return invoice.url;
    }
    const invoiceId = invoice.invoice_id || invoice.id;
    const invoiceKey = invoice.invoice_key || invoice.reference_number || invoice.id;
    if (!invoiceId && !invoiceKey) {
        return "#";
    }
    let url_prefix = "https://app.fawaterk.com/invoice/";
    url_prefix =
        invoice.invoice_provider === "shakeout" ? "https://dash.shake-out.com/invoice/" : url_prefix;
    return `${url_prefix}${invoiceId}/${invoiceKey || invoiceId}`;
};

const payment = {
    getInvoiceUrl,
};

export default payment;

