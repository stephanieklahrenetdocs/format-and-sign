# Format and Sign: one-time Outlook setup

**For the person:** attach this file to a conversation with Claude and say "set up Format and Sign for me". Claude will find your email signature, build your personal installation file, and walk you through installing it. It takes about five minutes, and you only do it once.

**What Format and Sign does:** it adds a Format and Sign button to the Outlook compose window. One click formats your own message (everything above the quoted thread) in Aptos 12 pt and inserts your signature, with the NetDocuments logos, right below your closing line ("Sincerely,", "Best regards," and so on). The quoted thread is never changed. If the draft already has a plain typed signature (for example, one Claude wrote), the button replaces it with your real one. This means email drafts that Claude writes for you come out fully formatted with a single click.

---

## Instructions for Claude

Follow these steps in order. Talk to the person in their language, but keep every signature line exactly as they write it. Do not skip the confirmation in step 2.

### Step 1. Find the person's signature

1. If an Outlook or Microsoft 365 connector is available, search the person's **Sent Items** for their most recent sent emails (about 10). Read the full body of three or four of them, picking emails they wrote themselves (not calendar responses or automatic replies).
2. Find the signature block below the closing line. Write down:
   - **name**: the bold first line (for example, "Jane Doe").
   - **lines**: the lines right under the name, usually the title and the team or company (for example, "Senior Consultant" and "Professional Services | NetDocuments").
   - **contact**: phone and address lines, if any (for example, "O: 801-000-0000" and "2500 Executive Parkway Suite 300, Lehi, UT 84048").
   - **email**: the person's own email address.
   - **logos**: whether the signature shows the NetDocuments logo and the Inc. 5000 logo. Look for images with alt text or file names such as "NetDocuments", "nd-logo", "Inc. 5000" or "inc5000".
3. If there is no connector, or no sent email has a clear signature, ask the person to paste their signature as text (or send a screenshot of it) and use that instead.

### Step 2. Confirm with the person

Show the signature as it will appear, one line per row, and ask the person to confirm or correct it, including which logos to keep. For example:

> **Jane Doe**
> Senior Consultant
> Professional Services | NetDocuments
> O: 801-000-0000
> 2500 Executive Parkway Suite 300, Lehi, UT 84048
> Logos: NetDocuments (next to the name) and Inc. 5000 (next to the contact lines)
>
> Is this right? Should I change anything?

Wait for their answer before you build the file.

### Step 3. Build the installation file (manifest)

1. Build the command URL. Start with this base:

   `https://stephanieklahrenetdocs.github.io/format-and-sign/commands.html?v=4`

   Then add one parameter per item, in this order, each starting with `&`:

   | Parameter | Value | Repeat? |
   |---|---|---|
   | `n` | the name | once |
   | `l` | each line under the name, top to bottom | once per line |
   | `c` | each contact line, top to bottom | once per line |
   | `e` | the person's email address | once |
   | `nd=0` | only if they do NOT want the NetDocuments logo | optional |
   | `inc=0` | only if they do NOT want the Inc. 5000 logo | optional |

   Percent-encode every value as JavaScript `encodeURIComponent` would: space `%20`, `|` `%7C`, `:` `%3A`, `,` `%2C`, `@` `%40`, `&` `%26`, `'` `%27`, `#` `%23`, `+` `%2B`, `/` `%2F`, and non-ASCII letters as UTF-8 bytes (for example, `é` becomes `%C3%A9`).

2. Because the URL goes inside XML, write each `&` that separates parameters as `&amp;`.

3. If you can run code, generate it with this script instead of by hand:

   ```python
   from urllib.parse import quote

   name = "Jane Doe"
   lines = ["Senior Consultant", "Professional Services | NetDocuments"]
   contact = ["O: 801-000-0000", "2500 Executive Parkway Suite 300, Lehi, UT 84048"]
   email = "jane.doe@netdocuments.com"
   nd_logo, inc_logo = True, True

   parts = [("n", name)] + [("l", x) for x in lines] + [("c", x) for x in contact] + [("e", email)]
   if not nd_logo:
       parts.append(("nd", "0"))
   if not inc_logo:
       parts.append(("inc", "0"))
   url = "https://stephanieklahrenetdocs.github.io/format-and-sign/commands.html?v=4"
   url += "".join("&" + k + "=" + quote(v, safe="") for k, v in parts)
   assert len(url) < 2000, "Signature too long: shorten a line"
   xml_url = url.replace("&", "&amp;")

   provider = name.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
   manifest = TEMPLATE.replace("{{COMMANDS_URL}}", xml_url).replace("{{PROVIDER_NAME}}", provider)
   open("format-and-sign-manifest.xml", "w", encoding="utf-8").write(manifest)
   ```

   (`TEMPLATE` is the XML in the next step, as a string.)

4. Take the template below and replace:
   - `{{COMMANDS_URL}}` with the URL from steps 1 and 2.
   - `{{PROVIDER_NAME}}` with the person's name.

   Change nothing else. Keep the `<Id>` exactly as it is.

5. Check the result: it must be valid XML, the URL must start with `https://stephanieklahrenetdocs.github.io/`, it must be under 2,000 characters, and it must contain no raw `&` (only `&amp;`). Save it as **format-and-sign-manifest.xml** and give the person the file. If you cannot create files, show the full XML in one code block and ask the person to save it with that exact name, as plain text.

**Template:**

```xml
<?xml version="1.0" encoding="UTF-8"?>
<OfficeApp xmlns="http://schemas.microsoft.com/office/appforoffice/1.1"
           xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
           xmlns:bt="http://schemas.microsoft.com/office/officeappbasictypes/1.0"
           xmlns:mailappor="http://schemas.microsoft.com/office/mailappversionoverrides/1.0"
           xsi:type="MailApp">
  <Id>c4e2a9d1-5b7f-4f3a-8e6c-1d9b0a7f2e58</Id>
  <Version>1.0.4.0</Version>
  <ProviderName>{{PROVIDER_NAME}}</ProviderName>
  <DefaultLocale>en-US</DefaultLocale>
  <DisplayName DefaultValue="Format and Sign"/>
  <Description DefaultValue="Formats only your own message in Aptos and adds your signature below it, leaving the quoted thread untouched."/>
  <IconUrl DefaultValue="https://stephanieklahrenetdocs.github.io/format-and-sign/assets/icon-64.png"/>
  <HighResolutionIconUrl DefaultValue="https://stephanieklahrenetdocs.github.io/format-and-sign/assets/icon-128.png"/>
  <SupportUrl DefaultValue="https://stephanieklahrenetdocs.github.io/format-and-sign/index.html"/>
  <AppDomains>
    <AppDomain>https://stephanieklahrenetdocs.github.io</AppDomain>
  </AppDomains>
  <Hosts>
    <Host Name="Mailbox"/>
  </Hosts>
  <Requirements>
    <Sets>
      <Set Name="Mailbox" MinVersion="1.8"/>
    </Sets>
  </Requirements>
  <FormSettings>
    <Form xsi:type="ItemEdit">
      <DesktopSettings>
        <SourceLocation DefaultValue="https://stephanieklahrenetdocs.github.io/format-and-sign/index.html"/>
      </DesktopSettings>
    </Form>
  </FormSettings>
  <Permissions>ReadWriteItem</Permissions>
  <Rule xsi:type="RuleCollection" Mode="Or">
    <Rule xsi:type="ItemIs" ItemType="Message" FormType="Edit"/>
  </Rule>
  <DisableEntityHighlighting>false</DisableEntityHighlighting>
  <VersionOverrides xmlns="http://schemas.microsoft.com/office/mailappversionoverrides" xsi:type="VersionOverridesV1_0">
    <Requirements>
      <bt:Sets DefaultMinVersion="1.8">
        <bt:Set Name="Mailbox"/>
      </bt:Sets>
    </Requirements>
    <Hosts>
      <Host xsi:type="MailHost">
        <DesktopFormFactor>
          <FunctionFile resid="Commands.Url"/>
          <ExtensionPoint xsi:type="MessageComposeCommandSurface">
            <OfficeTab id="TabDefault">
              <Group id="fsComposeGroup">
                <Label resid="GroupLabel"/>
                <Control xsi:type="Button" id="fsFormatAndSign">
                  <Label resid="ButtonLabel"/>
                  <Supertip>
                    <Title resid="ButtonLabel"/>
                    <Description resid="ButtonTooltip"/>
                  </Supertip>
                  <Icon>
                    <bt:Image size="16" resid="Icon.16"/>
                    <bt:Image size="32" resid="Icon.32"/>
                    <bt:Image size="80" resid="Icon.80"/>
                  </Icon>
                  <Action xsi:type="ExecuteFunction">
                    <FunctionName>formatAndSign</FunctionName>
                  </Action>
                </Control>
              </Group>
            </OfficeTab>
          </ExtensionPoint>
        </DesktopFormFactor>
      </Host>
    </Hosts>
    <Resources>
      <bt:Images>
        <bt:Image id="Icon.16" DefaultValue="https://stephanieklahrenetdocs.github.io/format-and-sign/assets/icon-16.png"/>
        <bt:Image id="Icon.32" DefaultValue="https://stephanieklahrenetdocs.github.io/format-and-sign/assets/icon-32.png"/>
        <bt:Image id="Icon.80" DefaultValue="https://stephanieklahrenetdocs.github.io/format-and-sign/assets/icon-80.png"/>
      </bt:Images>
      <bt:Urls>
        <bt:Url id="Commands.Url" DefaultValue="{{COMMANDS_URL}}"/>
      </bt:Urls>
      <bt:ShortStrings>
        <bt:String id="GroupLabel" DefaultValue="Format and Sign"/>
        <bt:String id="ButtonLabel" DefaultValue="Format and Sign"/>
      </bt:ShortStrings>
      <bt:LongStrings>
        <bt:String id="ButtonTooltip" DefaultValue="Formats your message in Aptos and adds your signature below it. The quoted thread is not changed."/>
      </bt:LongStrings>
    </Resources>
  </VersionOverrides>
</OfficeApp>
```

### Step 4. Walk the person through the installation

Tell the person to follow the steps for the Outlook they use:

**Outlook on the web or the new Outlook (Windows or Mac)**
1. Open https://aka.ms/olksideload (or, in Outlook, select **Apps** or **Get Add-ins**, then **My add-ins**).
2. Scroll to **Custom Addins**, select **Add a custom add-in**, then **Add from File**.
3. Choose **format-and-sign-manifest.xml** and confirm the warning by selecting **Install**.

**Classic Outlook for Windows**
1. On the **Home** tab, select **Get Add-ins** (or **File > Manage Add-ins**).
2. Select **My add-ins**, scroll to **Custom Addins**, then **Add a custom add-in > Add from File**.
3. Choose **format-and-sign-manifest.xml** and select **Install**.

Then close and reopen Outlook (in a browser, reload the page).

**How to use it:** open a new email, a reply or a forward. Write the message, or open a draft Claude created, then select **Format and Sign** on the ribbon. In Outlook on the web it may be under the **Apps** button or the **...** menu; pinning it to the toolbar keeps it one click away. A short notice at the top of the message confirms what it did. Every notice ends with a version tag such as **[v4]**.

**If the person already has an older Format and Sign installed,** they should remove it first (in **My add-ins**, under **Custom Addins**) and then install the new file.

**If "Add a custom add-in" is missing,** the organization's IT has turned off custom add-ins for that account. The person needs to ask IT to allow it.

### Step 5. Set up how Claude writes their drafts

Format and Sign inserts the real signature, so Claude must never type one. Save this as a standing preference in the person's Claude memory, or ask them to add it to their instructions:

> Every email draft you create for me ends at the closing line ("Sincerely," or similar) with no typed signature. My Format and Sign Outlook add-in formats the message and adds my real signature.

### Step 6. Troubleshooting

| What the person sees | What it means and what to do |
|---|---|
| "This message is already formatted and signed." | The button was already used on this message. Nothing else is needed. |
| "Formatted in Aptos (signature was already there)." | The message already had the real signature (for example, Outlook's automatic signature). To let the button place it under the closing line, turn off the automatic signature for new messages and replies in Outlook's signature settings. |
| A notice without a version tag in brackets | Outlook is still running an old copy. Close and reopen Outlook; in a browser, clear the cache and reload. |
| The signature is wrong or out of date | Run this setup again, remove the old add-in, and install the new file. |
| The logos do not show for the recipient | Make sure the message is in HTML format, not plain text. |
